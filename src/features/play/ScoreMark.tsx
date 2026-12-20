import { StyleSheet, View } from 'react-native';
import { Txt } from '@/ui/components';
import { colors as c, radius } from '@/ui/theme';

export function scoreColor(delta: number) {
  return delta < 0 ? c.mint : delta > 0 ? c.lightGold : c.pearl;
}

export function ScoreMark({
  strokes,
  par,
  scale,
  quick = false,
  selected = false,
  draft = false,
}: {
  strokes: number;
  par: number;
  scale: number;
  quick?: boolean;
  selected?: boolean;
  draft?: boolean;
}) {
  const delta = strokes - par;
  const ink = selected ? c.navy : draft ? c.lightGold : scoreColor(delta);
  const marked = !draft && delta !== 0;
  const size = quick ? 36 * scale : Math.min(36, 28 * scale);
  const shape = {
    borderRadius: delta < 0 ? radius.pill : 5,
    borderWidth: quick ? 1.5 : 1.25,
  };
  // Reserve both outlines so the numbers and captions share a baseline.
  return (
    <View
      style={[
        s.frame,
        shape,
        { borderColor: marked && Math.abs(delta) >= 2 ? ink : 'transparent' },
      ]}
    >
      <View
        style={[
          s.center,
          shape,
          { minWidth: size, minHeight: size, borderColor: marked ? ink : 'transparent' },
        ]}
      >
        <Txt
          variant={quick ? 'number' : 'strong'}
          color={ink}
          maxFontSizeMultiplier={quick ? undefined : 1.35}
          style={quick && strokes >= 10 ? { fontSize: 23 } : undefined}
        >
          {strokes}
        </Txt>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  frame: { padding: 2 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
