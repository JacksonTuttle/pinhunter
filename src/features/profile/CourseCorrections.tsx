import { useRef, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useGame } from '@/services/GameProvider';
import { Screen, Button, Tap, Txt, styles, feedback } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { courses, holesFor, nineAt } from '../play/yardages';
import { type CourseNote } from '../play/courseMarks';
import { mapHoles, toGround } from '../terrain/land';
import { CorrectionPreview } from '../play/HoleTools';
import { mapYards } from '../terrain/measure';

function label(note: CourseNote) {
  const { card, index } = note;
  const nine = nineAt(card, index);
  return (
    courses[card.version].name +
    ' · ' +
    (nine ? nine + ' ' + ((index % 9) + 1) : 'Hole ' + (index + 1))
  );
}
function landmark(note: CourseNote) {
  const hole = mapHoles(note.card)[note.index]!;
  const p = toGround(hole, note.spot, holesFor(note.card)[note.index]!.yards);
  return (
    '≈' +
    Math.round(mapYards(p, hole.tee, hole)) +
    ' yd from mapped tee · ' +
    Math.round(mapYards(p, hole.pin, hole)) +
    ' yd to center'
  );
}
export default function CourseCorrections() {
  const { data, commit } = useGame();
  const notes = data.courseNotes ?? [];
  const [selected, select] = useState<CourseNote>();
  const [confirm, ask] = useState(false);
  const [error, fail] = useState('');
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [showText, display] = useState(false);
  function choose(value?: CourseNote) {
    select(value);
    ask(false);
    display(false);
    fail('');
  }
  async function remove(note: CourseNote) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const ok = await commit((d) => ({
      ...d,
      courseNotes: d.courseNotes?.filter((n) => n.id !== note.id),
    }));
    setBusy(false);
    lock.current = false;
    if (ok) {
      choose();
      feedback('success');
    } else fail('Couldn’t remove this correction. Retry when you have free space.');
  }
  const text =
    selected &&
    [
      label(selected),
      selected.kind,
      landmark(selected),
      selected.detail,
      JSON.stringify(selected),
    ].join('\n');
  return (
    <Screen title="Course corrections" back demo={false} subtitle="Saved on this device">
      {!notes.length ? (
        <View style={styles.group}>
          <Txt>See something out of place?</Txt>
          <Txt color={c.secondary}>
            In Scout, tap the flag and choose Report a map issue. Mark the spot and describe the
            change.
          </Txt>
          <Button label="Find a course" onPress={() => router.push('/play')} />
        </View>
      ) : selected && text ? (
        <View style={styles.group}>
          <Txt variant="heading">{label(selected)}</Txt>
          <Txt color={c.lightGold}>{selected.kind}</Txt>
          <Txt>{selected.detail}</Txt>
          <CorrectionPreview note={selected} />
          <Txt variant="caption" color={c.secondary}>
            {landmark(selected)}
          </Txt>
          {!!error && (
            <Txt accessibilityRole="alert" color={c.danger}>
              {error}
            </Txt>
          )}
          {confirm ? (
            <>
              <Txt>Remove this local note? This can’t be undone.</Txt>
              <Button label="Remove correction" disabled={busy} onPress={() => remove(selected)} />
              <Button secondary label="Cancel" disabled={busy} onPress={() => ask(false)} />
            </>
          ) : (
            <>
              <Txt color={c.secondary}>
                Share a copy for review. Reports include the course, hole and selected spot. They
                don’t change the published map.
              </Txt>
              <Button
                label="Share correction"
                onPress={async () => {
                  if (Platform.OS === 'web') {
                    display(true);
                    return;
                  }
                  try {
                    await Share.share({ message: text });
                  } catch {
                    display(true);
                  }
                }}
              />
              {showText && <Txt selectable>{text}</Txt>}
              <Button secondary label="All corrections" onPress={() => choose()} />
              <Tap style={{ justifyContent: 'center' }} onPress={() => ask(true)}>
                <Txt color={c.danger}>Remove</Txt>
              </Tap>
            </>
          )}
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          <Txt color={c.secondary}>
            Review a correction and share it when you’re ready. Nothing is sent automatically.
          </Txt>
          {notes.map((n) => (
            <Tap
              key={n.id}
              style={{
                gap: space.xs,
                borderTopWidth: 1,
                borderTopColor: c.stroke,
                paddingTop: space.md,
              }}
              onPress={() => choose(n)}
            >
              <Txt variant="strong" color={c.lightGold}>
                {label(n)}
              </Txt>
              <Txt>
                {n.kind} · {n.detail}
              </Txt>
            </Tap>
          ))}
        </View>
      )}
    </Screen>
  );
}
