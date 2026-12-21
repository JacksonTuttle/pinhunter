import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { ChevronDown, ChevronLeft, ChevronRight } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { Sheet } from '@/ui/Sheet';
import { Explorer } from '../terrain/Explorer';
import { catalog } from './catalog';
import { previewLand } from './previewLand';
import { previewMaps } from './previewMaps';
import { ConditionsProvider } from '../play/PlayingConditions';
import { CourseOverview } from './CourseOverview';

interface Props {
  siteId: number;
  initialHole: number;
  exit: () => void;
}

export function CourseScout({ siteId, initialHole, exit }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const site = catalog.find((s) => s.id === siteId && !s.card);
  const map = useMemo(() => {
    const source = previewMaps[siteId];
    if (!site || !source) return null;
    try {
      return previewLand(site, source.load(), source.photo);
    } catch {
      return null;
    }
  }, [site, siteId]);
  const [index, select] = useState(() =>
    map?.holes[initialHole] ? initialHole : map?.holes.length ? 0 : -1,
  );
  const [picker, showPicker] = useState(false);
  if (!map || !site)
    return (
      <View
        style={[styles.screen, styles.group, { justifyContent: 'center', padding: space.gutter }]}
      >
        <Txt variant="heading">Course map unavailable</Txt>
        <Button label="Go back" onPress={exit} />
      </View>
    );
  const { land, holes } = map;
  const hole = holes[index];
  const rise = hole ? Math.round((land.heightAt(hole.pin) - land.heightAt(hole.tee)) / 0.3048) : 0;
  return (
    <View style={styles.screen}>
      <ConditionsProvider area={land.area}>
        {hole ? (
          <Explorer hole={hole} top={top} index={index} exit={exit} />
        ) : (
          <CourseOverview land={land} top={top} />
        )}
      </ConditionsProvider>
      <View style={[styles.row, s.header, { top: Math.max(8, top) }]}>
        <Tap accessibilityLabel="Exit scouting" style={s.center} onPress={exit}>
          <ChevronLeft size={26} color={c.pearl} />
        </Tap>
        <View style={{ flex: 1 }}>
          <Txt variant="label" color={c.lightGold} maxFontSizeMultiplier={1.12}>
            SCOUT · PREVIEW ONLY
          </Txt>
          <Txt
            variant="subheading"
            maxFontSizeMultiplier={1.2}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {site.name}
          </Txt>
        </View>
      </View>
      <View style={[s.footer, { paddingBottom: Math.max(bottom, space.md) }]}>
        {holes.length ? (
          <View style={styles.between}>
            <Tap
              accessibilityLabel="Previous scouting hole"
              style={s.center}
              onPress={() => select(index <= 0 ? holes.length - 1 : index - 1)}
            >
              <ChevronLeft size={22} color={c.pearl} />
            </Tap>
            <Tap
              style={[s.center, { flex: 1 }]}
              onPress={() => showPicker(true)}
              accessibilityLabel="Choose scouting hole"
            >
              <View style={styles.row}>
                <Txt variant="subheading">{hole ? 'Hole ' + (index + 1) : 'Course overview'}</Txt>
                <ChevronDown size={16} color={c.gold} />
              </View>
              {hole && (
                <Txt variant="caption" color={c.secondary} style={{ textAlign: 'center' }}>
                  {hole.green ? 'Mapped green' : 'Est. route end'} ·{' '}
                  {rise ? (rise > 0 ? '+' : '') + rise + ' ft' : 'Level'}
                </Txt>
              )}
            </Tap>
            <Tap
              accessibilityLabel="Next scouting hole"
              style={s.center}
              onPress={() => select((index + 1) % holes.length)}
            >
              <ChevronRight size={22} color={c.pearl} />
            </Tap>
          </View>
        ) : (
          <Txt variant="caption" color={c.secondary} style={{ textAlign: 'center' }}>
            Course overview · Hole routes unavailable
          </Txt>
        )}
      </View>
      {picker && (
        <Sheet title="Scout a hole" close={() => showPicker(false)}>
          <Txt variant="caption" color={c.secondary}>
            Approximate routes and elevations. Flag positions use mapped green centers or estimated
            route ends. No scoring.
          </Txt>
          <Button
            secondary
            label="Course overview"
            onPress={() => {
              select(-1);
              showPicker(false);
            }}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {holes.map((h, i) => (
              <Tap
                key={h.way}
                accessibilityLabel={'Scout hole ' + (i + 1)}
                accessibilityState={{ selected: i === index }}
                style={[s.center, s.choice, { backgroundColor: i === index ? c.gold : c.elevated }]}
                onPress={() => {
                  select(i);
                  showPicker(false);
                }}
              >
                <Txt variant="strong" color={i === index ? c.navy : c.pearl}>
                  {i + 1}
                </Txt>
              </Tap>
            ))}
          </View>
        </Sheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  header: { position: 'absolute', left: space.xs, right: space.lg },
  center: { alignItems: 'center', justifyContent: 'center' },
  footer: {
    borderTopColor: c.stroke,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space.sm,
    paddingHorizontal: space.lg,
  },
  choice: { width: '30%', borderRadius: 10 },
});
