import { useState, useEffect, useRef } from 'react';
import { Image, View, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { photoRepository, squareCrop } from '@/services/profilePhoto';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { Initials } from './Initials';

export function ProfilePhoto({ name, prefix }: { name?: string; prefix: string }) {
  const [repo] = useState(() => photoRepository(AsyncStorage, prefix));
  const [data, show] = useState<string | null>(null);
  const [busy, wait] = useState(true);
  const [error, fail] = useState('');
  const lock = useRef(false),
    mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    let current = true;
    repo
      .read()
      .then(
        (value) => {
          if (current) show(value);
        },
        () => {
          if (current) fail('Couldn’t read your photo. Choose another to replace it.');
        },
      )
      .finally(() => {
        if (current) wait(false);
      });
    return () => {
      current = false;
      mounted.current = false;
    };
  }, [repo]);
  async function change(remove = false) {
    if (lock.current || busy) return;
    lock.current = true;
    wait(true);
    fail('');
    try {
      if (remove) {
        await repo.remove();
        show(null);
        return;
      }
      const { launchImageLibraryAsync } = await import('expo-image-picker');
      const pick = await launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: Platform.OS === 'ios',
        aspect: [1, 1],
        exif: false,
        quality: 0.9,
      });
      const asset = pick.assets?.[0];
      if (!mounted.current || !asset || pick.canceled) return;
      const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
      const context = ImageManipulator.manipulate(asset.uri);
      try {
        const image = await context
          .crop(squareCrop(asset.width, asset.height))
          .resize({ width: 192, height: 192 })
          .renderAsync();
        try {
          const { base64 } = await image.saveAsync({
            base64: true,
            format: SaveFormat.JPEG,
            compress: 0.82,
          });
          if (!mounted.current) return;
          if (!base64) throw Error('No photo');
          await repo.save(base64);
          show(base64);
        } finally {
          image.release();
        }
      } finally {
        context.release();
      }
    } catch {
      fail(
        remove
          ? 'Couldn’t remove your photo. Try again.'
          : 'Couldn’t save this photo. Check storage or choose another image.',
      );
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return (
    <View style={styles.group}>
      <View style={styles.row}>
        {data ? (
          <Image
            source={{ uri: 'data:image/jpeg;base64,' + data }}
            accessibilityLabel="Your profile picture"
            style={{ width: 60, height: 60, borderRadius: 30 }}
            onError={() => {
              fail('Choose another photo. This image could not be opened.');
              show(null);
            }}
          />
        ) : (
          <Initials size={60} name={name || 'Pin Theory'} />
        )}
        <View style={{ flex: 1 }}>
          <Tap disabled={busy} onPress={() => change()} style={{ justifyContent: 'center' }}>
            <Txt variant="strong" color={c.lightGold}>
              {busy ? 'Updating photo…' : data ? 'Change photo' : 'Add photo'}
            </Txt>
          </Tap>
          <Txt variant="caption" color={c.secondary}>
            Only on this device. Friends see initials.
          </Txt>
        </View>
        {!!data && (
          <Tap
            accessibilityLabel="Remove profile photo"
            disabled={busy}
            onPress={() => change(true)}
            style={{ justifyContent: 'center' }}
          >
            <Txt color={c.secondary}>Remove</Txt>
          </Tap>
        )}
      </View>
      {!!error && (
        <Txt accessibilityRole="alert" color={c.danger}>
          {error}
        </Txt>
      )}
    </View>
  );
}
