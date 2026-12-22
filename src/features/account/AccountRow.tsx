import { router } from 'expo-router';
import { View } from 'react-native';
import { accountsEnabled } from '@/services/accounts';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { ChevronRight } from '@/ui/icons';
import { useAccount } from './AccountProvider';
import { useSync } from './SyncProvider';
export function AccountRow() {
  const { member } = useAccount();
  const { label } = useSync();
  if (!accountsEnabled) return null;
  const title = member
    ? member.verified
      ? 'My account'
      : 'Verify email'
    : 'Sign in or create account';
  return (
    <Tap
      accessibilityLabel={title}
      accessibilityHint={member ? label : 'Guest. Saved on this device.'}
      style={styles.between}
      onPress={() => router.push('/account')}
    >
      <View style={{ flex: 1 }}>
        <Txt variant="strong">{title}</Txt>
        <Txt variant="caption" color={c.secondary}>
          {member ? label : 'Guest · Saved on this device'}
        </Txt>
      </View>
      <ChevronRight size={18} color={c.gold} />
    </Tap>
  );
}
