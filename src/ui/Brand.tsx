import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Txt } from './components';
import { colors as c } from './theme';

export function Pin({ size = 22, color = c.pearl }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        d="M5 22V2C10 1 13 7 21 5C17 10 12 12 5 11M2 22h6"
      />
    </Svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel="PinHunter"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
    >
      <Pin size={compact ? 21 : 27} color={c.lightGold} />
      <Txt
        variant="heading"
        maxFontSizeMultiplier={1.25}
        style={{
          fontFamily: 'DisplayBold',
          fontSize: compact ? 20 : 25,
          letterSpacing: -0.65,
          marginTop: -4,
        }}
      >
        PinHunter
      </Txt>
    </View>
  );
}

export function CaddieBag({ color }: { color: string }) {
  return (
    <Svg width={23} height={24} viewBox="0 0 24 26" aria-hidden>
      <Path
        d="M6 10h12l-1 14H7L6 10Zm1 4h10M7 21h10M8 10 6.5 4H3V2h4l1 2M12 10V2h4v2h-4M15 10l2-4h4l-.5 2h-4M6 12q-6 5 1 10"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
