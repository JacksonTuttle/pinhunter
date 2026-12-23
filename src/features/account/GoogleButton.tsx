import { GoogleSigninButton } from '@react-native-google-signin/google-signin';

export default function GoogleButton({
  disabled,
  press,
}: {
  disabled: boolean;
  press: () => void;
}) {
  return (
    <GoogleSigninButton
      size={GoogleSigninButton.Size.Wide}
      color={GoogleSigninButton.Color.Light}
      accessibilityRole="button"
      accessibilityLabel="Sign in with Google"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={press}
      style={{ width: '100%', height: 52 }}
    />
  );
}
