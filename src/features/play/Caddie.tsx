import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Button, Options, Txt, styles } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { colors as c } from '@/ui/theme';
import { minimum, type Forecast } from './forecast';
import { flightColor, missColor } from './Tracer';
import type { Target } from './accuracy';

export function Caddie({
  children,
  model,
  par,
  index,
  close,
  select,
  enabled,
  toggle,
}: {
  children?: ReactNode;
  model: Forecast;
  par: number;
  index: number;
  close: () => void;
  select: (target: Target) => void;
  enabled: boolean;
  toggle: () => void;
}) {
  const { key, specific, stats, miss, hitChance } = model;
  const fairway = key === 'fairway';
  const target = fairway ? 'fairway' : 'green';
  return (
    <Sheet
      title="Caddie"
      close={close}
      footer={<Button label="Back to the hole" onPress={close} />}
    >
      {children}
      {par !== 3 && (
        <Options
          options={['fairway', 'gir'] as const}
          selected={key}
          onSelect={select}
          label={(k) => (k === 'fairway' ? 'Fairway' : 'Green in regulation')}
        />
      )}
      <View style={{ gap: 8 }}>
        <Txt variant="label" color={c.lightGold}>
          {fairway ? 'FAIRWAY' : 'GREEN IN REGULATION'} · ESTIMATE
        </Txt>
        {hitChance === null ? (
          <>
            <Txt variant="heading">
              {stats.count} of {minimum} results logged
            </Txt>
            <Txt color={c.secondary}>
              Record five {target} results in Score for your first estimate.
            </Txt>
          </>
        ) : (
          <>
            <View style={styles.row}>
              <Txt variant="number" style={{ fontSize: 38 }} color={c.lightGold}>
                {hitChance}%
              </Txt>
              <View style={{ flex: 1 }}>
                <Txt variant="strong">{fairway ? 'Fairway hit' : 'Green in regulation'}</Txt>
                <Txt variant="caption" color={c.secondary}>
                  {stats.hits} hits in {stats.count} logged
                </Txt>
              </View>
            </View>
            <Txt color={c.secondary}>
              {specific ? `Hole ${index + 1} from these tees` : 'Across holes and tees'} · Your
              latest {stats.count} answers. The estimate adds one hit and one miss to temper small
              samples.
            </Txt>
            {miss ? (
              <View style={{ gap: 5 }}>
                <Txt variant="heading" color={missColor}>
                  Common miss · {miss.direction}
                </Txt>
                <Txt>
                  {miss.count} of {stats.misses} misses went {miss.direction.toLowerCase()}.
                </Txt>
              </View>
            ) : (
              <Txt>No clear miss pattern yet. Log where each miss finished.</Txt>
            )}
          </>
        )}
      </View>
      <View style={styles.line} />
      <Txt variant="heading">Shot tracers</Txt>
      <Txt color={flightColor}>Solid blue · Planned shot to your target</Txt>
      <Txt color={missColor}>Dashed gold · Common miss when a pattern emerges</Txt>
      <Txt variant="caption" color={c.secondary}>
        Tracer paths are illustrative. The estimate uses your logged results only. It cannot account
        for your club, swing, wind or GPS position.
      </Txt>
      <Button label={enabled ? 'Hide tracers' : 'Show tracers'} onPress={toggle} secondary />
    </Sheet>
  );
}
