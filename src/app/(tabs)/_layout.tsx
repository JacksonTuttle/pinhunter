import { useAccount } from '@/features/account/AccountProvider';
import { memberTabs } from '@/features/account/access';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { ChartNoAxesColumn, House, Target, Trophy } from '@/ui/icons';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors as c } from '@/ui/theme';
import { SelectionMark, Tap, Txt } from '@/ui/components';
import { Pin } from '@/ui/Brand';
import { useReducedMotion } from '@/ui/useReducedMotion';

const tabs = [
  { name: 'index', label: 'Home', icon: House },
  { name: 'stats', label: 'Stats', icon: ChartNoAxesColumn },
  { name: 'play', label: 'Play', icon: Pin },
  { name: 'events', label: 'Events', icon: Trophy },
  { name: 'training', label: 'Training', icon: Target },
];

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[s.shell, { paddingBottom: Math.max(8, bottom) }]}>
      <View style={s.bar}>
        {state.routes.map((route, i) => {
          const tab = tabs.find((t) => t.name === route.name);
          if (!tab) return null;
          const focused = state.index === i;
          const Icon = tab.icon;
          const color = focused ? c.gold : c.secondary;
          return (
            <Tap
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={s.tab}
            >
              {focused && <SelectionMark top />}
              <Icon size={21} strokeWidth={focused ? 1.9 : 1.6} color={color} />
              <Txt
                maxFontSizeMultiplier={1.35}
                color={color}
                variant="caption"
                style={{
                  fontSize: 11.5,
                  fontFamily: focused ? 'Semi' : 'Medium',
                  maxWidth: '100%',
                  textAlign: 'center',
                }}
              >
                {tab.label}
              </Txt>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const reduceMotion = useReducedMotion();
  const { member } = useAccount();
  return (
    <Tabs
      tabBar={(props) => (member ? <TabBar {...props} /> : null)}
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'fade',
        sceneStyle: { backgroundColor: c.navy },
      }}
    >
      <Tabs.Screen name="index" options={{ title: member ? 'Home' : 'PinTheory' }} />
      <Tabs.Protected guard={!!member}>
        {memberTabs.map((name) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{ title: tabs.find((t) => t.name === name)!.label }}
          />
        ))}
      </Tabs.Protected>
    </Tabs>
  );
}

const s = StyleSheet.create({
  shell: { backgroundColor: 'rgba(7,19,29,0.98)', borderTopWidth: 1, borderTopColor: c.stroke },
  bar: { width: '100%', maxWidth: 620, alignSelf: 'center', flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', gap: 4, minHeight: 55, paddingTop: 10, paddingBottom: 4 },
});
