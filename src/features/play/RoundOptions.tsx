import { Switch, View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { styles, Txt } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';

function Setting({
  title,
  detail,
  value,
  change,
}: {
  title: string;
  detail: string;
  value: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <View style={styles.between}>
      <View style={{ flex: 1, gap: space.xs }}>
        <Txt variant="strong">{title}</Txt>
        <Txt variant="caption" color={c.secondary}>
          {detail}
        </Txt>
      </View>
      <Switch
        accessibilityLabel={title}
        accessibilityHint={detail}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
        value={value}
        onValueChange={change}
        trackColor={{ true: c.forest, false: c.elevated }}
        thumbColor={value ? c.gold : c.secondary}
      />
    </View>
  );
}

export function RoundOptions({
  tournament,
  choose,
}: {
  tournament: boolean;
  choose: (v: boolean) => void;
}) {
  const { data, update } = useGame();
  return (
    <View style={{ gap: space.md }}>
      {!data.active && (
        <Setting
          title="Tournament mode"
          detail="2D distances and scoring only. No club advice, slope or wind. Locked for the round."
          value={tournament}
          change={choose}
        />
      )}
      {tournament ? (
        <Txt color={c.lightGold} variant="caption">
          {data.active ? 'Tournament mode · ' : ''}Check that local rules allow distance measurement
          before using GPS.
        </Txt>
      ) : (
        <Setting
          title="Battery saver"
          value={!!data.batterySaver}
          change={(batterySaver) => update((d) => ({ ...d, batterySaver }))}
          detail="Start play in 2D. Switch to 3D anytime. GPS accuracy stays the same."
        />
      )}
    </View>
  );
}
