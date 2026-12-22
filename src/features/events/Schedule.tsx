import { router } from 'expo-router';
import { View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { Tap, Txt, styles } from '@/ui/components';
import { Check, ChevronRight } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { dateLabel } from '../play/golf';
import { isLocalEvent, schedule, teams, type Competition } from './scheduleModel';

export function useSchedule() {
  const { data } = useGame();
  const result = schedule(data.localEvents ?? []);
  if (__DEV__) return result;
  return {
    upcoming: result.upcoming.filter(isLocalEvent),
    completed: result.completed.filter(isLocalEvent),
    all: result.all.filter(isLocalEvent),
    active: [],
  };
}

export function TeamAvatar({ team }: { team: (typeof teams)[number] }) {
  return (
    <View
      style={{
        backgroundColor: team.color,
        width: 34,
        height: 34,
        borderRadius: 18,
        borderWidth: 2,
        borderColor: c.navy,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt variant="caption" maxFontSizeMultiplier={1.1} style={{ fontSize: 11 }}>
        {team.initials}
      </Txt>
    </View>
  );
}
export function Teams() {
  return (
    <View style={{ flexDirection: 'row' }}>
      {teams.map((t, i) => (
        <View key={t.name} style={{ marginLeft: i ? -7 : 0 }}>
          <TeamAvatar team={t} />
        </View>
      ))}
    </View>
  );
}

export function EventRow({ event }: { event: Competition }) {
  const { data } = useGame();
  const local = isLocalEvent(event);
  const date = new Date(event.date);
  return (
    <Tap
      onPress={() => router.push({ pathname: '/event', params: { id: event.id } })}
      style={[
        styles.row,
        { paddingVertical: 13, gap: 12, borderBottomColor: c.stroke, borderBottomWidth: 1 },
      ]}
    >
      <View
        accessible
        accessibilityLabel={dateLabel(event.date)}
        style={{ alignItems: 'center', width: 43 }}
      >
        <Txt variant="label" color={c.lightGold}>
          {date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
        </Txt>
        <Txt variant="number" style={{ fontSize: 22 }}>
          {date.getDate()}
        </Txt>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="strong">{event.name}</Txt>
        <Txt variant="caption" color={c.secondary}>
          {event.format} · {event.holes} holes{local ? '' : ' · Demo'}
        </Txt>
        {local && (
          <Txt variant="caption" color={c.mint}>
            Your event
          </Txt>
        )}
      </View>
      {data.attending.includes(event.id) && (
        <Check size={18} color={c.mint} accessibilityLabel="Joined" />
      )}
      <ChevronRight size={17} color={c.secondary} />
    </Tap>
  );
}
