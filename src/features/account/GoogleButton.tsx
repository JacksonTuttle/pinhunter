import { useFonts } from 'expo-font';
import { Image, Pressable, StyleSheet, Text } from 'react-native';
import { radius, space } from '@/ui/theme';

const label = 'Sign in with Google';

export default function GoogleButton({
  disabled,
  press,
}: {
  disabled: boolean;
  press: () => void;
}) {
  const [ready] = useFonts({
    GoogleSansMedium: require('../../../assets/google-signin/GoogleSans-Medium.ttf'),
  });

  // Keep the logo, surface and text opaque in every state, including while the
  // native account picker is open. The shared Tap dims the entire control.
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => [s.button, (pressed || disabled) && s.neutral]}
    >
      <Image
        accessible={false}
        accessibilityIgnoresInvertColors
        source={require('../../../assets/google-signin/g-logo.png')}
        resizeMode="contain"
        style={s.logo}
      />
      <Text style={[s.label, ready && s.loaded, disabled && s.disabled]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: '#747775',
    backgroundColor: '#FFFFFF',
  },
  neutral: { backgroundColor: '#F2F2F2' },
  logo: { width: 20, height: 20 },
  label: {
    color: '#1F1F1F',
    fontFamily: 'Medium',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    flexShrink: 1,
  },
  loaded: { fontFamily: 'GoogleSansMedium' },
  disabled: { color: '#565A5D' },
});
