import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
  StyleSheet,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createContext, useContext, useLayoutEffect, type ReactNode, type Ref } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { colors as c, space } from './theme';
import { X } from './icons';
import { Tap, Txt, styles } from './components';
import { useReducedMotion } from './useReducedMotion';

// A native Modal covers the app-level notice, including its retry action.
export const SheetNotice = createContext<{
  notice: ReactNode;
  setVisible: (visible: boolean) => void;
} | null>(null);

export function Sheet({
  title,
  cover,
  close,
  children,
  footer,
  fixedHeader,
  scrollRef,
  scrollKey,
  busy = false,
}: {
  title: ReactNode;
  cover?: ReactNode;
  footer?: ReactNode;
  fixedHeader?: ReactNode;
  scrollRef?: Ref<ScrollViewInstance>;
  scrollKey?: number;
  busy?: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const { bottom, top } = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const status = useContext(SheetNotice);
  const setVisible = status?.setVisible;
  useLayoutEffect(() => {
    if (!setVisible) return;
    setVisible(true);
    return () => setVisible(false);
  }, [setVisible]);
  return (
    <Modal
      transparent
      visible
      animationType={reduce ? 'none' : 'fade'}
      onRequestClose={() => {
        if (!busy) close();
      }}
    >
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={() => {
          if (!busy) close();
        }}
        style={{ flex: 1, justifyContent: 'flex-end', paddingTop: top + 10 }}
      >
        <Pressable
          accessible={false}
          disabled={busy}
          style={[StyleSheet.absoluteFill, { backgroundColor: '#02090FA6' }]}
          onPress={close}
        />
        {cover && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ flex: 1, marginTop: -top - 10, marginBottom: -26, overflow: 'hidden' }}
          >
            {cover}
          </View>
        )}
        <LinearGradient
          colors={[c.slate, c.navy]}
          style={{
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            height: fixedHeader ? '96%' : undefined,
            maxHeight: '96%',
            alignSelf: 'center',
            width: '100%',
            maxWidth: 620,
            paddingHorizontal: 20,
          }}
        >
          <View style={[styles.between, { paddingTop: 10, paddingBottom: 8 }]}>
            {typeof title === 'string' ? (
              <Txt
                accessibilityRole="header"
                accessibilityState={{ busy }}
                variant="heading"
                style={{ flex: 1 }}
              >
                {title}
              </Txt>
            ) : (
              <View style={{ flex: 1 }}>{title}</View>
            )}
            <Tap
              accessibilityLabel="Close"
              disabled={busy}
              onPress={close}
              style={{ alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={22} color={c.secondary} />
            </Tap>
          </View>
          {!busy && status?.notice}
          {fixedHeader}
          <ScrollView
            ref={scrollRef}
            key={scrollKey}
            pointerEvents={busy ? 'none' : 'auto'}
            accessibilityElementsHidden={busy}
            importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}
            automaticallyAdjustKeyboardInsets
            keyboardDismissMode={fixedHeader && Platform.OS !== 'web' ? 'on-drag' : undefined}
            keyboardShouldPersistTaps="handled"
            // Give the scroll indicator its own gutter outside the controls.
            style={{ marginHorizontal: -space.md }}
            contentContainerStyle={{
              paddingHorizontal: space.md,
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
