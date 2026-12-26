import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { ChevronRight } from '@/ui/icons';
import { guestGame, useGame } from '@/services/GameProvider';
import { guestTransfer } from './guestTransfer';

export function GuestTransferHint() {
  const { data } = useGame();
  const [available, set] = useState(false);
  useEffect(() => {
    let current = true;
    guestGame.read().then(
      (guest) => {
        if (current) set(guestTransfer(data, guest, true).available);
      },
      () => {
        if (current) set(false);
      },
    );
    return () => {
      current = false;
    };
  }, [data]);
  if (!available) return null;
  return (
    <Tap style={styles.between} onPress={() => router.push('/account')}>
      <View style={{ flex: 1 }}>
        <Txt variant="strong" color={c.lightGold}>
          Played as a guest?
        </Txt>
        <Txt variant="caption" color={c.secondary}>
          Review what you can copy in Account settings.
        </Txt>
      </View>
      <ChevronRight size={18} color={c.gold} />
    </Tap>
  );
}
