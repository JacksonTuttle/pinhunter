import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { aerial } from './aerial';
import type { Land, MappedHole } from './land';
import type { overhead } from './overhead';

export function OverheadPhoto({
  frame,
  land,
}: {
  frame: Pick<ReturnType<typeof overhead>, 'angle' | 'width' | 'height' | 'center'>;
  land: Land;
}) {
  // Keep layout dimensions bounded on short holes. Rotate about the image center.
  const size = 1280;
  return (
    <Image
      source={aerial(land)}
      accessible={false}
      pointerEvents="none"
      resizeMode="stretch"
      fadeDuration={0}
      style={{
        position: 'absolute',
        width: size,
        height: size,
        left: frame.center.x - size / 2,
        top: frame.center.y - size / 2,
        transform: [
          { rotate: frame.angle + 'rad' },
          { scaleX: frame.width / size },
          { scaleY: frame.height / size },
        ],
      }}
    />
  );
}

// A green and its surrounds make the hole recognizable at banner and thumbnail sizes.
export function CoursePortrait({
  hole,
  thumbnail = false,
}: {
  hole: MappedHole;
  thumbnail?: boolean;
}) {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const { area } = hole.land;
  const angle = -hole.bearing - 0.46,
    scale = Math.max(width, height) / (thumbnail ? 116 : 176);
  const dx = (area.width / 2 - hole.pin.x) * scale,
    dz = (area.depth / 2 - hole.pin.z) * scale;
  const center = {
    x: width * (thumbnail ? 0.51 : 0.61) + dx * Math.cos(angle) - dz * Math.sin(angle),
    y: height * (thumbnail ? 0.45 : 0.38) + dx * Math.sin(angle) + dz * Math.cos(angle),
    visible: true,
  };
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize({ width, height });
      }}
    >
      {!!width && !!height && (
        <OverheadPhoto
          land={hole.land}
          frame={{ center, width: area.width * scale, height: area.depth * scale, angle }}
        />
      )}
    </View>
  );
}
