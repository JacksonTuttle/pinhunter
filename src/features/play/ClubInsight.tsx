import { useMemo } from 'react';
import { View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { Txt } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { clubHistory, pattern, totalMatch } from './clubHistory';

export function ClubInsight({ yards, club }: { yards?: number; club?: string }) {
  const { data } = useGame();
  const samples = useMemo(() => clubHistory(data.rounds), [data.rounds]);
  const bag = data.bag ?? Array.from(samples.keys(), (name) => ({ name, yards: null }));
  const match = club ? pattern(samples, club) : totalMatch(samples, bag, yards ?? 0);
  if (!match) return null;
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="strong" color={c.mint}>
        {club ? 'Typical total' : 'Closest GPS total'} · {match.name} · {match.typical} yd
      </Txt>
      <Txt variant="caption" color={c.secondary}>
        Middle half {match.low}–{match.high} yd · {match.count} GPS shots across all rounds.
        Includes roll. Use carry to clear hazards.
      </Txt>
    </View>
  );
}
