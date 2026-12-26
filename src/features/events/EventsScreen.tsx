import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState, useRef } from 'react';
import { Image, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Options, Screen, Section, Tap, Txt, styles } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { ArrowRight, Bookmark, ChevronRight, Plus } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { photos } from '@/ui/photos';
import { useGame } from '@/services/GameProvider';
import { toggle } from '@/services/progress';
import { sharedLogin } from '@/services/accounts';
import { useFriends } from '../friends/FriendsProvider';
import { relativeLabel } from '../play/golf';
import { FriendsContent } from '../friends/FriendsScreen';
import { Leaderboard } from '../friends/Leaderboard';
import { EventRow, Teams, useSchedule } from './Schedule';
import {
  calendarDay,
  eventDate,
  exhibition,
  formats,
  isLocalEvent,
  type Competition,
} from './scheduleModel';

const sections = ['Schedule', 'Friends', 'Leaderboard'] as const;

export default function EventsScreen() {
  const { links, offline } = useFriends();
  const incoming = links.filter((l) => l.kind === 'incoming');
  const playing = links.filter((l) => l.kind === 'friend' && l.playing);
  const { board } = useLocalSearchParams<{ board?: string }>();
  const [boardLength, setBoardLength] = useState<9 | 18>(18);
  const [section, select] = useState<(typeof sections)[number]>('Schedule');
  useFocusEffect(
    useCallback(() => {
      if ((board === '9' || board === '18') && sharedLogin) {
        setBoardLength(board === '9' ? 9 : 18);
        select('Leaderboard');
        router.setParams({ board: undefined });
      }
    }, [board, setBoardLength, select]),
  );
  return (
    <Screen title="Events" compactTitle={section === 'Schedule' ? 'Events' : section} demo={false}>
      {(__DEV__ || sharedLogin) && (
        <Options options={sections} selected={section} onSelect={select} />
      )}
      {section === 'Schedule' && (
        <Tap style={styles.between} onPress={() => router.push('/team-match')}>
          <View style={{ flex: 1 }}>
            <Txt color={c.lightGold} variant="strong">
              Team match
            </Txt>
            <Txt color={c.secondary} variant="caption">
              2v2v2v2 · Score together on one phone
            </Txt>
          </View>
          <ChevronRight size={20} color={c.lightGold} />
        </Tap>
      )}
      {section === 'Schedule' && !offline && !!(incoming.length || playing.length) && (
        <Tap onPress={() => select('Friends')} style={styles.between}>
          <View style={{ flex: 1 }}>
            {incoming.length > 0 && (
              <Txt variant="strong" color={c.lightGold}>
                {incoming.length === 1
                  ? incoming[0]!.name + ' sent a friend request'
                  : incoming.length + ' new friend requests'}
              </Txt>
            )}
            {playing.map((friend) => (
              <Txt key={friend.id} color={c.mint}>
                {friend.name} ·{' '}
                {friend.live
                  ? relativeLabel(friend.live.relative) +
                    ' through ' +
                    friend.live.through +
                    ' of ' +
                    friend.live.holes
                  : 'Playing now'}
              </Txt>
            ))}
          </View>
          <ChevronRight size={18} color={c.gold} />
        </Tap>
      )}
      {section === 'Schedule' ? (
        <EventSchedule />
      ) : section === 'Friends' ? (
        <FriendsContent />
      ) : (
        <Leaderboard
          holes={boardLength}
          choose={setBoardLength}
          openFriends={() => select('Friends')}
        />
      )}
    </Screen>
  );
}

function EventSchedule() {
  const { data, update, commit } = useGame();
  const { upcoming, completed } = useSchedule();
  const [mode, setMode] = useState<'create' | 'join' | null>(null);
  const [template, setTemplate] = useState<string>(formats[0]);
  const [holes, setHoles] = useState<9 | 18>(18);
  const [name, setName] = useState('');
  const [date, setDate] = useState(calendarDay(new Date()));
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const saved = data.templates ?? [formats[3]];
  function close() {
    setMode(null);
    setError('');
  }
  function open(event: Competition) {
    close();
    router.push({ pathname: '/event', params: { id: event.id } });
  }
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const intent = useRef<number | null>(null);
  async function submit() {
    if (lock.current) return;
    const create = mode === 'create';
    const start = eventDate(date.trim());
    if (create && !name.trim()) return setError('Give your event a name.');
    if (create && !start) return setError('Enter today or a future date as YYYY-MM-DD.');
    const now = intent.current ?? Date.now();
    const event = create
      ? {
          name: name.trim(),
          date: start!,
          id: 'local-' + now,
          code: now.toString(36).toUpperCase(),
          format: template,
          details: 'Your local event at Eagle Hills.',
          holes,
        }
      : upcoming.find((e) => e.code === code.trim().toUpperCase());
    if (!event) return setError('Use an upcoming event code from this device.');
    lock.current = true;
    intent.current = now;
    setBusy(true);
    setError('');
    const saved = await commit((d) => ({
      ...d,
      ...(create && !d.localEvents?.some((e) => e.id === event.id)
        ? { localEvents: [...(d.localEvents ?? []), event] }
        : {}),
      attending: d.attending.includes(event.id) ? d.attending : [...d.attending, event.id],
    }));
    setBusy(false);
    if (!saved) {
      lock.current = false;
      return setError('Couldn’t save. Keep your entry and try again.');
    }
    intent.current = null;
    open(event);
    setName('');
    setCode('');
    lock.current = false;
  }
  return (
    <>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Button label="Create event" icon={Plus} onPress={() => setMode('create')} />
        </View>
        <View style={{ flex: 1 }}>
          <Button secondary label="Join with code" onPress={() => setMode('join')} />
        </View>
      </View>
      <View>
        <Section title="Your events" />
        {upcoming.some(isLocalEvent) ? (
          upcoming.filter(isLocalEvent).map((event) => <EventRow key={event.id} event={event} />)
        ) : (
          <Txt color={c.secondary}>No upcoming rounds. Create an event to plan your next game.</Txt>
        )}
      </View>
      {__DEV__ && (
        <>
          <Section title="Explore demo events" />
          <Tap style={{ overflow: 'hidden', borderRadius: 10 }} onPress={() => open(exhibition)}>
            <Image
              accessible={false}
              source={photos.tee}
              style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
            />
            <LinearGradient
              colors={['#06182075', '#06182055', '#03101AF5']}
              style={{ padding: 17, gap: 8 }}
            >
              <View style={styles.between}>
                <Txt variant="label" color={c.lightGold}>
                  SAMPLE MATCH
                </Txt>
                <Txt style={s.badge} variant="caption">
                  2v2v2v2
                </Txt>
              </View>
              <Txt variant="heading" style={{ marginTop: 26 }}>
                {exhibition.name}
              </Txt>
              <View style={styles.between}>
                <Teams />
                <View style={styles.row}>
                  <Txt variant="caption">Leaderboard</Txt>
                  <ArrowRight size={17} color={c.pearl} />
                </View>
              </View>
            </LinearGradient>
          </Tap>
          {upcoming
            .filter((e) => !isLocalEvent(e))
            .map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
        </>
      )}
      {completed.length > 0 && (
        <View>
          <Section title="Completed" />
          {completed.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </View>
      )}
      <View>
        <Section title="Saved templates" />
        {saved.length ? (
          saved.map((f) => (
            <Tap
              key={f}
              style={styles.row}
              onPress={() => {
                setTemplate(f);
                setMode('create');
              }}
            >
              <Bookmark color={c.gold} size={18} />
              <Txt variant="strong">{f}</Txt>
            </Tap>
          ))
        ) : (
          <Txt color={c.secondary}>Save a format when you create an event.</Txt>
        )}
      </View>
      {mode && (
        <Sheet
          busy={busy}
          title={mode === 'join' ? 'Join with code' : 'Create event'}
          close={close}
        >
          <Txt variant="caption" color={c.secondary}>
            Events and codes stay on this device. Online play is coming later.
          </Txt>
          {mode === 'create' ? (
            <>
              <TextInput
                accessibilityLabel="Event name"
                placeholder="Event name"
                placeholderTextColor={c.secondary}
                maxLength={60}
                value={name}
                onChangeText={setName}
                style={s.input}
              />
              {!!error && (
                <Txt accessibilityRole="alert" color={c.danger}>
                  {error}
                </Txt>
              )}
              <Txt variant="caption">Eagle Hills · 9 AM CT · YYYY-MM-DD</Txt>
              <TextInput
                accessibilityLabel="Event date"
                value={date}
                onChangeText={setDate}
                style={s.input}
              />
              <Options
                options={[9, 18] as const}
                selected={holes}
                label={(n) => n + ' holes'}
                onSelect={setHoles}
              />
              {formats.map((format) => (
                <Tap
                  key={format}
                  haptic={template !== format}
                  style={styles.between}
                  accessibilityState={{ selected: template === format }}
                  onPress={() => setTemplate(format)}
                >
                  <Txt
                    variant="strong"
                    style={{ flex: 1 }}
                    color={template === format ? c.lightGold : c.secondary}
                  >
                    {format}
                  </Txt>
                  <View
                    style={{
                      borderRadius: 10,
                      width: 16,
                      height: 16,
                      borderWidth: 1,
                      borderColor: c.secondary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {template === format && (
                      <View
                        style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.gold }}
                      />
                    )}
                  </View>
                </Tap>
              ))}
              <Tap
                style={styles.row}
                onPress={() =>
                  update((d) => ({
                    ...d,
                    templates: toggle(d.templates ?? [formats[3]], template),
                  }))
                }
              >
                <Bookmark color={c.gold} size={18} />
                <Txt variant="caption" color={c.gold}>
                  {saved.includes(template) ? 'Remove saved template' : 'Save format as template'}
                </Txt>
              </Tap>
            </>
          ) : (
            <>
              <TextInput
                style={s.input}
                accessibilityLabel="Event code"
                value={code}
                autoCapitalize="characters"
                placeholder="Event code"
                placeholderTextColor={c.secondary}
                onChangeText={setCode}
              />
              {upcoming[0] && (
                <Txt variant="caption" color={c.secondary}>
                  {isLocalEvent(upcoming[0]) ? 'Your code' : 'Demo code'} · {upcoming[0].code} for{' '}
                  {upcoming[0].name}
                </Txt>
              )}
            </>
          )}
          {!!error && mode === 'join' && (
            <Txt accessibilityRole="alert" color={c.danger}>
              {error}
            </Txt>
          )}
          <Button
            disabled={busy}
            label={busy ? 'Saving…' : mode === 'create' ? 'Save event' : 'Join event'}
            onPress={submit}
          />
        </Sheet>
      )}
    </>
  );
}
const s = StyleSheet.create({
  input: {
    fontFamily: 'Body',
    backgroundColor: c.elevated,
    color: c.pearl,
    fontSize: 16,
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: 12,
  },
  badge: {
    backgroundColor: c.overlay,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
});
