import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { ArrowLeft, Globe, Minus, Plus, Map as MapIcon } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { previewUrl, type Site } from './catalog';
import { holePreview } from './holePreview';

type Frame = ReturnType<typeof holePreview>;
function Aerial({
  uri,
  frame,
  zoom,
  toggle,
  name,
}: {
  uri: string;
  frame?: Frame;
  zoom: boolean;
  toggle: () => void;
  name: string;
}) {
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (status !== 'loading') return;
    const timer = setTimeout(() => setStatus('error'), 15000);
    return () => clearTimeout(timer);
  }, [status]);
  const Icon = zoom ? Minus : Plus;
  const tee = frame?.path[0],
    pin = frame?.path.at(-1);
  return (
    <View style={s.preview}>
      {status !== 'error' && (
        <Image
          key={attempt}
          source={{ uri }}
          accessibilityLabel={name + ' aerial preview'}
          style={[
            StyleSheet.absoluteFill,
            frame && { transform: [{ rotate: frame.angle + 'rad' }, { scale: frame.scale }] },
          ]}
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('error')}
        />
      )}
      {status === 'loading' && (
        <ActivityIndicator color={c.gold} accessibilityLabel="Loading aerial" />
      )}
      {status === 'error' && (
        <>
          <Txt>Aerial unavailable</Txt>
          <Tap
            onPress={() => {
              retry((n) => n + 1);
              setStatus('loading');
            }}
            style={styles.row}
          >
            <Txt color={c.gold}>Retry</Txt>
          </Tap>
        </>
      )}
      {status === 'ready' &&
        (frame && tee && pin ? (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" viewBox="0 0 400 400" aria-hidden>
              <Path
                d={'M' + frame.path.map((p) => p.x + ' ' + p.y).join(' L')}
                fill="none"
                stroke="#04222BAA"
                strokeWidth={5}
              />
              <Path
                d={'M' + frame.path.map((p) => p.x + ' ' + p.y).join(' L')}
                fill="none"
                stroke="white"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeDasharray="3 7"
              />
              <Circle cx={tee.x} cy={tee.y} r={6} fill="white" stroke={c.navy} strokeWidth={2} />
              <Path
                d={`M${pin.x} ${pin.y}v-30l21 7 -21 8`}
                stroke={c.navy}
                strokeWidth={2}
                fill={c.gold}
              />
              <Circle cx={pin.x} cy={pin.y} r={6} fill={c.gold} stroke={c.navy} strokeWidth={2} />
            </Svg>
          </View>
        ) : (
          <Tap accessibilityLabel={zoom ? 'Zoom out' : 'Zoom in'} onPress={toggle} style={s.zoom}>
            <Icon size={22} color={c.pearl} />
          </Tap>
        ))}
    </View>
  );
}

export function Preview({
  site,
  back,
  open,
}: {
  site: Site;
  back: () => void;
  open: (url: string) => void;
}) {
  const [zoom, setZoom] = useState(false);
  const [index, select] = useState(-1);
  const route = site.holes?.[index];
  const frame = route && holePreview(route);
  const uri = frame?.uri ?? previewUrl(site, zoom);
  return (
    <>
      <Tap style={styles.row} onPress={back}>
        <ArrowLeft size={20} color={c.gold} />
        <Txt color={c.lightGold}>All courses</Txt>
      </Tap>
      <Txt variant="heading">{site.name}</Txt>
      <Aerial
        key={uri}
        uri={uri}
        frame={frame}
        zoom={zoom}
        toggle={() => setZoom(!zoom)}
        name={site.name + (route ? ' hole ' + (index + 1) : '')}
      />
      {site.holes && (
        <View style={{ gap: 5 }}>
          <Txt variant="strong" accessibilityLiveRegion="polite">
            {route ? 'Hole ' + (index + 1) : 'Select a hole'}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
            {[undefined, ...site.holes].map((hole, n) => (
              <Tap
                key={n}
                style={[s.choice, n === index + 1 && { backgroundColor: c.gold }]}
                accessibilityLabel={hole ? 'Preview hole ' + n : 'Course overview'}
                accessibilityState={{ selected: n === index + 1 }}
                onPress={() => select(n - 1)}
              >
                {hole ? (
                  <Txt variant="strong" color={index === n - 1 ? c.navy : c.pearl}>
                    {n}
                  </Txt>
                ) : (
                  <MapIcon size={19} color={index === -1 ? c.navy : c.pearl} />
                )}
              </Tap>
            ))}
          </View>
        </View>
      )}
      <Txt variant="caption" color={c.secondary}>
        USGS The National Map · {site.holes ? 'Approximate routes' : 'Aerial preview'} · No scoring
      </Txt>
      <Button
        icon={Globe}
        secondary
        label="Open Google Earth"
        onPress={() =>
          open(
            frame?.earth ??
              `https://earth.google.com/web/@${site.latitude},${site.longitude},0a,2300d,35y,0h,0t,0r`,
          )
        }
      />
    </>
  );
}
const s = StyleSheet.create({
  choice: {
    borderRadius: 12,
    backgroundColor: c.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    aspectRatio: 1,
    width: '100%',
    overflow: 'hidden',
    backgroundColor: c.elevated,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoom: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: c.overlay,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
