import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { TeamAvatar, useSchedule } from '@/features/events/Schedule';
import { teams, exhibition, isLocalEvent, past } from '@/features/events/scheduleModel';
import { dateLabel, relativeLabel } from '@/features/play/golf';
import { Button, Screen, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { useGame } from '@/services/GameProvider';
import { toggle } from '@/services/progress';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { all, upcoming } = useSchedule();
  const { data, update } = useGame();
  const event = all.find((e) => e.id === id);
  if (!event)
    return (
      <Screen title="Event unavailable" back demo={false}>
        <Txt>Check the event on the device where it was created.</Txt>
      </Screen>
    );
  const active = id === exhibition.id;
  const joined = data.attending.includes(id);
  return (
    <Screen
      back
      title={event.name}
      subtitle={'Eagle Hills · ' + event.holes + ' holes'}
      demo={!isLocalEvent(event)}
    >
      <Txt variant="label" color={c.lightGold}>
        {event.format.toUpperCase()}
      </Txt>
      <Txt variant="strong">
        {dateLabel(event.date)} ·{' '}
        {new Date(event.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}{' '}
        CT
      </Txt>
      <Txt color={c.secondary}>{event.details}</Txt>
      {upcoming.includes(event) ? (
        <>
          <View style={styles.line} />
          <Txt variant="strong">
            {isLocalEvent(event) ? 'Local code' : 'Demo code'} · {event.code}
          </Txt>
          <Button
            label={joined ? 'Leave event' : 'Join event'}
            secondary={joined}
            onPress={() => update((d) => ({ ...d, attending: toggle(d.attending, id) }))}
          />
          <Txt color={c.secondary} variant="caption">
            Your RSVP stays on this device.
          </Txt>
        </>
      ) : active || id === past.id ? (
        <>
          <Txt variant="heading">{active ? 'Leaderboard' : 'Final results'}</Txt>
          <Txt variant="caption" color={c.secondary}>
            {active ? 'Demo standings through 12 · No live updates' : 'Demo standings · 18 holes'}
          </Txt>
          {teams.map((t, i) => (
            <View style={styles.row} key={t.name}>
              <Txt variant="strong">{i + 1}.</Txt>
              <TeamAvatar team={t} />
              <Txt variant="strong" style={{ flex: 1 }}>
                {t.name}
              </Txt>
              <Txt variant="strong" color={c.lightGold}>
                {relativeLabel(active ? t.active : t.final)}
              </Txt>
            </View>
          ))}
        </>
      ) : (
        <Txt color={c.secondary}>No results were recorded for this event.</Txt>
      )}
    </Screen>
  );
}
