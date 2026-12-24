import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { ChevronLeft, ChevronRight, type LucideIcon } from '@/ui/icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type PressableProps,
  type TextProps,
  type ViewProps,
} from 'react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { colors as c, radius, space, type } from './theme';
import { useCompactHeader } from './useCompactHeader';

export function Txt({
  variant = 'body',
  color = c.pearl,
  style,
  ...props
}: TextProps & { variant?: keyof typeof type; color?: string }) {
  return (
    <Text
      {...props}
      style={[{ color, fontWeight: 'normal', fontVariant: ['tabular-nums'] }, type[variant], style]}
    />
  );
}

export function feedback(kind: 'selection' | 'success' = 'selection') {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  const pulse =
    kind === 'success'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.selectionAsync();
  void pulse.catch(() => undefined);
}

export function Tap({ style, onPress, haptic, ...props }: PressableProps & { haptic?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      accessibilityState={
        props.disabled ? { ...props.accessibilityState, disabled: true } : props.accessibilityState
      }
      onPress={
        onPress
          ? (event) => {
              if (haptic) feedback();
              onPress(event);
            }
          : undefined
      }
      style={(state) => [
        { minWidth: 44, minHeight: 44 },
        typeof style === 'function' ? style(state) : style,
        state.pressed && { opacity: 0.72 },
        props.disabled && { opacity: 0.42 },
      ]}
    />
  );
}

export function Gold() {
  return (
    <LinearGradient
      pointerEvents="none"
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0.75 }}
      colors={['#E9D2A4', c.gold, '#D4B47A']}
      style={StyleSheet.absoluteFill}
    />
  );
}

export function Demo({ compact = false }: { compact?: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel="Demo mode"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        alignSelf: 'center',
      }}
    >
      <View style={{ height: 5, width: 5, borderRadius: 3, backgroundColor: c.gold }} />
      <Txt
        variant="label"
        maxFontSizeMultiplier={1.25}
        style={{ fontSize: 10, letterSpacing: 1.35, textShadowColor: c.navy, textShadowRadius: 3 }}
        color={c.lightGold}
      >
        {compact ? 'DEMO' : 'DEMO MODE'}
      </Txt>
    </View>
  );
}

export function Background({ blend = false }: { blend?: boolean }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[blend ? c.navy : '#0E202C', c.navy, '#07131D']}
      locations={[0, 0.46, 1]}
      style={StyleSheet.absoluteFill}
    />
  );
}

export function Button({
  label,
  onPress,
  icon: Icon,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const color = secondary ? c.pearl : c.navy;
  return (
    <Tap
      disabled={disabled}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.button, secondary && styles.secondary]}
    >
      {!secondary && <Gold />}
      {Icon && (
        <View>
          <Icon size={18} color={color} strokeWidth={2} />
        </View>
      )}
      <Txt variant="strong" style={{ textAlign: 'center', flexShrink: 1 }} color={color}>
        {label}
      </Txt>
    </Tap>
  );
}

export function Panel({ style, ...props }: ViewProps) {
  return <View {...props} style={[styles.panel, style]} />;
}

export function Section({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={[styles.between, { minHeight: 44 }]}>
      <Txt accessibilityRole="header" variant="heading" style={{ flexShrink: 1 }}>
        {title}
      </Txt>
      {action && onPress && (
        <Tap onPress={onPress} style={[styles.row, { minHeight: 44, gap: 2 }]}>
          <Txt variant="caption" color={c.gold} style={{ fontFamily: 'Semi' }}>
            {action}
          </Txt>
          <ChevronRight size={16} color={c.gold} />
        </Tap>
      )}
    </View>
  );
}

export function SelectionMark({ top = false }: { top?: boolean }) {
  return <View pointerEvents="none" style={[styles.mark, top ? { top: 0 } : { bottom: 2 }]} />;
}

export function Options<T extends string | number>({
  options,
  selected,
  onSelect,
  label = String,
  accessibilityLabel,
}: {
  accessibilityLabel?: (value: T) => string;
  options: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
  label?: (value: T) => string;
}) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = Math.min(620, width) - 2 * space.gutter < options.length * fontScale * 78;
  return (
    <View style={[styles.options, stacked && { flexDirection: 'column' }]}>
      {options.map((value) => {
        const active = selected === value;
        return (
          <Tap
            key={value}
            accessibilityLabel={accessibilityLabel?.(value)}
            aria-pressed={Platform.OS === 'web' ? active : undefined}
            haptic={!active}
            onPress={() => onSelect(value)}
            accessibilityState={{ selected: active }}
            style={[
              styles.option,
              !stacked && {
                flexGrow: 1,
                flexBasis: 'auto',
                minWidth: options.length === 3 ? '30%' : '45%',
                maxWidth: '100%',
              },
              active && { backgroundColor: c.elevated },
            ]}
          >
            <Txt
              style={{ fontFamily: 'Semi', textAlign: 'center', maxWidth: '100%' }}
              variant="caption"
              color={active ? c.lightGold : c.secondary}
            >
              {label(value)}
            </Txt>
            {active && <SelectionMark />}
          </Tap>
        );
      })}
    </View>
  );
}

export function Metric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <View style={styles.metric} accessible accessibilityLabel={label + ', ' + value}>
      <Txt variant="number" color={accent ? c.gold : c.pearl}>
        {value}
      </Txt>
      <Txt variant="caption" color={c.secondary} style={{ textAlign: 'center', fontSize: 13 }}>
        {label}
      </Txt>
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

function Back({ action }: { action?: () => void }) {
  return (
    <Tap
      accessibilityLabel="Back"
      onPress={action ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
      style={[styles.row, { alignSelf: 'flex-start', marginLeft: -6, gap: 1 }]}
    >
      <ChevronLeft size={22} color={c.gold} />
      <Txt variant="strong" color={c.gold}>
        Back
      </Txt>
    </Tap>
  );
}

export function Screen({
  title,
  compactTitle,
  subtitle,
  children,
  back = false,
  demo,
}: {
  title: string;
  compactTitle?: string;
  subtitle?: string;
  children: ReactNode;
  back?: boolean | (() => void);
  demo: boolean;
}) {
  const insets = useSafeAreaInsets();
  const header = useCompactHeader();
  const pinned = !!compactTitle && !!back;
  const backButton = back && <Back action={typeof back === 'function' ? back : undefined} />;
  const compact = !!compactTitle && header.compact;
  const bar = (
    <View
      style={[styles.header, { paddingTop: insets.top + space.xs }, compact && styles.scrolled]}
    >
      <View style={[styles.content, styles.row, { minHeight: 44 }]}>
        {backButton}
        {compact && (
          <Txt
            accessibilityRole="header"
            variant="strong"
            style={{ flex: 1, textAlign: back ? 'right' : 'left' }}
          >
            {compactTitle}
          </Txt>
        )}
        {compact && demo && <Demo compact />}
      </View>
    </View>
  );
  return (
    <View style={styles.screen}>
      {!compactTitle && <Background />}
      {pinned && bar}
      <ScrollView
        onScroll={compactTitle ? header.onScroll : undefined}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: pinned ? space.sm : insets.top + (back ? 4 : 20),
            paddingBottom: back ? insets.bottom + 28 : 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: 6 }}>
          {!pinned && backButton}
          <View
            style={styles.between}
            aria-hidden={compact}
            accessibilityElementsHidden={compact}
            importantForAccessibility={compact ? 'no-hide-descendants' : 'auto'}
            onLayout={
              compactTitle
                ? (e) => header.measure(e.nativeEvent.layout.height + (pinned ? space.sm : 0))
                : undefined
            }
          >
            <Txt variant="title" accessibilityRole="header" style={{ flexShrink: 1 }}>
              {title}
            </Txt>
            {demo && <Demo compact />}
          </View>
          {subtitle && (
            <Txt variant="caption" color={c.secondary}>
              {subtitle}
            </Txt>
          )}
        </View>
        {children}
      </ScrollView>
      {compact && !back && <View style={styles.floatingHeader}>{bar}</View>}
    </View>
  );
}

export function Loading({ label = 'Loading your game' }: { label?: string }) {
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaiting(true), 250);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View
      style={[styles.screen, { justifyContent: 'center' }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      {waiting && (
        <View
          style={[styles.content, { maxWidth: 390 }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <View style={[styles.placeholder, { width: '48%', height: 24 }]} />
          <View style={styles.row}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={[styles.placeholder, { flex: 1, height: 44 }]} />
            ))}
          </View>
          <Txt variant="caption" color={c.secondary}>
            {label}…
          </Txt>
        </View>
      )}
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.navy },
  header: {
    backgroundColor: c.navy,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
  },
  scrolled: { borderBottomColor: c.stroke },
  floatingHeader: { position: 'absolute', top: 0, left: 0, right: 0 },
  content: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingHorizontal: space.gutter,
    gap: 18,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  panel: {
    borderRadius: radius.medium,
    backgroundColor: 'rgba(23,42,56,0.48)',
    padding: space.lg,
    gap: space.md,
  },
  button: {
    minHeight: 46,
    overflow: 'hidden',
    paddingHorizontal: space.lg,
    paddingVertical: 10,
    borderRadius: radius.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    backgroundColor: c.gold,
  },
  secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#647885' },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
    borderRadius: 9,
    backgroundColor: c.slate,
    padding: 2,
  },
  option: {
    paddingHorizontal: space.xs,
    minHeight: 44,
    borderRadius: radius.small,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    position: 'absolute',
    alignSelf: 'center',
    width: space.xl,
    height: 3,
    borderRadius: 2,
    backgroundColor: c.gold,
  },
  placeholder: { backgroundColor: c.elevated, borderRadius: radius.small },
  metric: { flex: 1, alignItems: 'center', gap: space.xs },
  divider: { width: 1, backgroundColor: c.stroke, height: 38 },
  metrics: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, gap: 0 },
  line: { height: 1, backgroundColor: c.stroke },
  group: { gap: space.md },
});
