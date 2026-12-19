import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Button, Screen, Tap, Txt, styles } from '@/ui/components';
import { Plus, Trash2, RotateCcw } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { maxClubs, validBag, type Club } from './bag';

function draft(clubs: Club[]) {
  return clubs.map(({ name, yards }, id) => ({ name, yards: String(yards), id }));
}
export default function BagEditor() {
  const { data, update } = useGame();
  const [rows, setRows] = useState(() => draft(data.bag ?? golfer.clubs));
  const nextId = useRef(maxClubs);
  const clubs = rows.map(({ name, yards }) => ({ name: name.trim(), yards: Number(yards) }));
  const valid = validBag(clubs);
  function save() {
    if (!valid) return;
    const sorted = clubs.sort((a, b) => b.yards - a.yards);
    const defaults =
      sorted.length === golfer.clubs.length &&
      sorted.every(
        (club, i) => club.name === golfer.clubs[i]!.name && club.yards === golfer.clubs[i]!.yards,
      );
    update((d) => ({ ...d, bag: defaults ? undefined : sorted }));
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  }
  return (
    <Screen back title="Edit bag" demo={false}>
      <View style={styles.between}>
        <Txt variant="strong">
          Clubs · {rows.length}/{maxClubs}
        </Txt>
        <Txt variant="caption" color={c.secondary} style={{ marginRight: 54 }}>
          Carry (yd)
        </Txt>
      </View>
      <View style={{ gap: 10 }}>
        {rows.map(({ name, yards, id }, index) => {
          const patch = (change: Partial<ClubDraft>) =>
            setRows((list) => list.map((row) => (row.id === id ? { ...row, ...change } : row)));
          return (
            <View style={[styles.row, { gap: 7 }]} key={id}>
              <TextInput
                style={[s.input, { flex: 1, minWidth: 0, width: 0 }]}
                accessibilityLabel={'Club ' + (index + 1) + ' name'}
                value={name}
                maxLength={28}
                placeholder="Club name"
                autoCorrect={false}
                placeholderTextColor={c.secondary}
                onChangeText={(name) => patch({ name })}
              />
              <TextInput
                style={[s.input, { width: 76, textAlign: 'center' }]}
                accessibilityLabel={'Club ' + (index + 1) + ' carry in yards'}
                value={yards}
                maxFontSizeMultiplier={1.35}
                maxLength={3}
                keyboardType="number-pad"
                selectTextOnFocus
                placeholder="yd"
                placeholderTextColor={c.secondary}
                onChangeText={(value) => patch({ yards: value.replace(/\D/g, '') })}
              />
              <Tap
                accessibilityLabel={'Remove ' + (name || 'club ' + (index + 1))}
                disabled={rows.length === 1}
                accessibilityState={{ disabled: rows.length === 1 }}
                style={s.icon}
                onPress={() => setRows((list) => list.filter((item) => item.id !== id))}
              >
                <Trash2 color={rows.length === 1 ? c.stroke : c.secondary} size={19} />
              </Tap>
            </View>
          );
        })}
      </View>
      <View style={[styles.between, { flexWrap: 'wrap' }]}>
        <Tap
          style={styles.row}
          disabled={rows.length >= maxClubs}
          accessibilityState={{ disabled: rows.length >= maxClubs }}
          onPress={() => setRows([...rows, { id: nextId.current++, name: '', yards: '' }])}
        >
          <Plus size={18} color={c.lightGold} />
          <Txt color={rows.length >= maxClubs ? c.secondary : c.lightGold} variant="strong">
            Add club
          </Txt>
        </Tap>
        <Tap
          style={styles.row}
          accessibilityLabel="Restore demo bag"
          onPress={() => setRows(draft(golfer.clubs))}
        >
          <RotateCcw size={16} color={c.secondary} />
          <Txt variant="caption" color={c.secondary}>
            Reset
          </Txt>
        </Tap>
      </View>
      <Txt
        variant="caption"
        accessibilityLiveRegion="polite"
        color={valid ? c.secondary : c.lightGold}
      >
        {valid
          ? 'Carry guides your aim. Previous shots stay unchanged.'
          : 'Use unique club names and a carry of 1–500 yards.'}
      </Txt>
      <Button label="Save bag" disabled={!valid} onPress={save} />
    </Screen>
  );
}
type ClubDraft = ReturnType<typeof draft>[number];
const s = StyleSheet.create({
  input: {
    minHeight: 49,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: c.elevated,
    fontSize: 16,
    fontFamily: 'Medium',
    color: c.pearl,
  },
  icon: { alignItems: 'center', justifyContent: 'center' },
});
