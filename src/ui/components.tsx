import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { ChevronLeft, ChevronRight, type LucideIcon } from '@/ui/icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type TextProps,
  type ViewProps,
} from 'react-native';
import { type ReactNode } from 'react';
import { colors as c, radius, space, type } from './theme';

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

export function feedback() {
  if (Platform.OS === 'ios' || Platform.OS === 'android')
    void Haptics.selectionAsync().catch(() => undefined);
}

export function Tap({ style, onPress, ...props }: PressableProps) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onPress={
        onPress
          ? (event) => {
              feedback();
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

export function Options<T extends string | number>({
  options,
  selected,
  onSelect,
  label = String,
}: {
  options: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
  label?: (value: T) => string;
}) {
  return (
    <View style={styles.options}>
      {options.map((value) => {
        const active = selected === value;
        return (
          <Tap
            key={value}
            onPress={() => onSelect(value)}
            accessibilityState={{ selected: active }}
            style={[styles.option, active && { backgroundColor: c.elevated }]}
          >
            <Txt
              style={{ fontFamily: 'Semi', textAlign: 'center' }}
              variant="caption"
              color={active ? c.lightGold : c.secondary}
            >
              {label(value)}
            </Txt>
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

export function Screen({
  title,
  subtitle,
  children,
  back = false,
  demo = true,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  back?: boolean;
  demo?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Background />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + (back ? 4 : 20),
            paddingBottom: back ? insets.bottom + 28 : 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: 6 }}>
          {back && (
            <Tap
              accessibilityLabel="Back"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={[
                styles.row,
                { minHeight: 44, alignSelf: 'flex-start', marginLeft: -6, gap: 1 },
              ]}
            >
              <ChevronLeft size={22} color={c.gold} />
              <Txt variant="strong" color={c.gold}>
                Back
              </Txt>
            </Tap>
          )}
          <View style={styles.between}>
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
    </View>
  );
}

export function Loading() {
  return (
    <View style={[styles.screen, { justifyContent: 'center' }]}>
      <ActivityIndicator color={c.gold} size="large" accessibilityLabel="Loading your game" />
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.navy },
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
    gap: space.xs,
    borderRadius: 9,
    backgroundColor: c.slate,
    padding: 2,
  },
  option: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.small,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metric: { flex: 1, alignItems: 'center', gap: space.xs },
  divider: { width: 1, backgroundColor: c.stroke, height: 38 },
  metrics: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, gap: 0 },
  line: { height: 1, backgroundColor: c.stroke },
  group: { gap: space.md },
});
