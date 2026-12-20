import { usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { InputAccessoryView, Keyboard, Platform, View } from 'react-native';
import { Button, Tap, Txt, styles } from './components';
import { Sheet } from './Sheet';
import { colors as c, space } from './theme';

export function useDraft(dirty: boolean) {
  const saving = useRef(false);
  const leave = useRef(false);
  const [repeat, confirm] = useState<(() => void) | null>(null);
  const [state, setState] = useState<'editing' | 'saving' | 'failed'>('editing');
  usePreventRemove(dirty || state === 'saving', ({ repeat: proceed }) => {
    if (leave.current) return proceed();
    if (!saving.current) {
      Keyboard.dismiss();
      confirm(() => proceed);
    }
  });
  async function submit(write: () => Promise<boolean>, done: () => void) {
    if (saving.current) return;
    saving.current = true;
    setState('saving');
    Keyboard.dismiss();
    if (await write()) {
      leave.current = true;
      done();
    } else {
      saving.current = false;
      setState('failed');
    }
  }
  const prompt = repeat && (
    <Sheet title="Discard changes?" close={() => confirm(null)}>
      <Txt>Leaving now will lose your edits.</Txt>
      <Button label="Keep editing" onPress={() => confirm(null)} />
      <Button
        secondary
        label="Discard changes"
        onPress={() => {
          confirm(null);
          repeat();
        }}
      />
    </Sheet>
  );
  return {
    submit,
    busy: state === 'saving',
    footer: (
      <>
        {prompt}
        {state === 'failed' && (
          <Txt accessibilityRole="alert" color={c.danger}>
            Couldn’t save. Your edits are still here. Check free space and try again.
          </Txt>
        )}
      </>
    ),
  };
}

export function KeyboardDone({ id }: { id: string }) {
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={id}>
      <View
        style={{ backgroundColor: c.slate, alignItems: 'flex-end', paddingHorizontal: space.lg }}
      >
        <Tap onPress={Keyboard.dismiss} style={[styles.row, { justifyContent: 'center' }]}>
          <Txt variant="strong" color={c.lightGold}>
            Done
          </Txt>
        </Tap>
      </View>
    </InputAccessoryView>
  );
}
