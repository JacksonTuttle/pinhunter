import { Modal, Pressable, ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { colors as c } from './theme';
import { X } from './icons';
import { Tap, Txt, styles } from './components';
import { useReducedMotion } from './useReducedMotion';

export function Sheet({
  title,
  close,
  children,
  footer,
  scrollKey,
}: {
  title: ReactNode;
  footer?: ReactNode;
  scrollKey?: number;
  close: () => void;
  children: ReactNode;
}) {
  const { bottom, top } = useSafeAreaInsets();
  const reduce = useReducedMotion();
  return (
    <Modal transparent visible animationType={reduce ? 'none' : 'fade'} onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingTop: top + 10 }}>
        <Pressable
          accessible={false}
          style={[StyleSheet.absoluteFill, { backgroundColor: '#02090FA6' }]}
          onPress={close}
        />
        <LinearGradient
          colors={[c.slate, c.navy]}
          style={{
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            maxHeight: '96%',
            alignSelf: 'center',
            width: '100%',
            maxWidth: 620,
            paddingHorizontal: 20,
          }}
        >
          <View style={[styles.between, { paddingTop: 10, paddingBottom: 8 }]}>
            {typeof title === 'string' ? (
              <Txt accessibilityRole="header" variant="heading" style={{ flex: 1 }}>
                {title}
              </Txt>
            ) : (
              <View style={{ flex: 1 }}>{title}</View>
            )}
            <Tap
              accessibilityLabel="Close"
              onPress={close}
              style={{ alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={22} color={c.secondary} />
            </Tap>
          </View>
          <ScrollView
            key={scrollKey}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              gap: 14,
              paddingTop: 4,
              paddingBottom: footer ? 10 : Math.max(bottom, 18),
            }}
          >
            {children}
          </ScrollView>
          {footer && (
            <View style={{ paddingTop: 6, paddingBottom: Math.max(bottom, 16) }}>{footer}</View>
          )}
        </LinearGradient>
      </View>
    </Modal>
  );
}
