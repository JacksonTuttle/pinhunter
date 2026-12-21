import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { ArrowLeft, Globe, Minus, Plus, Map as MapIcon, Orbit } from '@/ui/icons';
import { CartPaths } from '../terrain/CartPaths';
import { cartPaths } from '../terrain/turf';
import { previewMaps } from './previewMaps';
import type { PreviewPack } from './previewLand';
import { colors as c } from '@/ui/theme';
import { previewUrl, type Site } from './catalog';
import { holePreview, photoTransform } from './holePreview';

type Frame = ReturnType<typeof holePreview>;
function Aerial({
  uri,
  frame,
  zoom,
  toggle,
  name,
  photo,
  pack,
  paths,
}: {
  uri: string;
  frame?: Frame;
  zoom: boolean;
  toggle: () => void;
  name: string;
  photo: number;
  pack: PreviewPack;
  paths: ReturnType<typeof cartPaths>;
}) {
  const detail = !pack.naip && (!!frame || zoom);
  const local = frame && photoTransform(frame, pack.area);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>(detail ? 'loading' : 'ready');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (status !== 'loading') return;
    const timer = setTimeout(() => setStatus('error'), 15000);
    return () => clearTimeout(timer);
  }, [status]);
  const span = 400 * (local?.scale ?? (zoom ? 2 : 1));
  const Icon = zoom ? Minus : Plus;
  const tee = frame?.path[0],
    pin = frame?.path.at(-1);
  return (
    <View style={s.preview}>
      {(!detail || status !== 'ready') && (
        <Image
          source={photo}
          accessibilityLabel={name + ' aerial preview'}
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            left: local ? `${100 * local.x}%` : 0,
            top: local ? `${100 * local.y}%` : 0,
            transform: [
              { rotate: (frame?.angle ?? 0) + 'rad' },
              { scale: local?.scale ?? (zoom ? 2 : 1) },
            ],
          }}
        />
      )}
      {detail && status !== 'error' && (
        <Image
          key={attempt}
          source={{ uri }}
          accessibilityLabel={name + ' aerial preview'}
          style={[
            StyleSheet.absoluteFill,
            { width: '100%', height: '100%' },
            frame && { transform: [{ rotate: frame.angle + 'rad' }, { scale: frame.scale }] },
          ]}
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('error')}
        />
      )}
      <CartPaths
        area={pack.area}
        paths={paths}
        viewBox="0 0 400 400"
        frame={{
          angle: frame?.angle ?? 0,
          center: { x: 200 + 400 * (local?.x ?? 0), y: 200 + 400 * (local?.y ?? 0), visible: true },
          width: span,
          height: span,
        }}
      />
      {frame && tee && pin ? (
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
      )}
      {status === 'loading' && (
        <ActivityIndicator
          style={s.detail}
          color={c.gold}
          accessibilityLabel="Loading aerial detail"
        />
      )}
      {status === 'error' && (
        <Tap
          accessibilityLabel="Retry aerial detail"
          accessibilityHint="The saved map is still available."
          onPress={() => {
            retry((n) => n + 1);
            setStatus('loading');
          }}
          style={s.detail}
        >
          <Txt variant="caption" style={{ flexShrink: 1 }}>
            Showing saved map
          </Txt>
          <Txt variant="caption" color={c.lightGold}>
            Retry detail
          </Txt>
        </Tap>
      )}
    </View>
  );
}

export function Preview({
  site,
  back,
  open,
  scout,
}: {
  site: Site;
  back: () => void;
  open: (url: string) => void;
  scout: (index: number) => void;
}) {
  const [zoom, setZoom] = useState(false);
  const [index, select] = useState(-1);
  const route = site.holes?.[index];
  const frame = route && holePreview(route);
  const source = previewMaps[site.id]!;
  const pack = source.load();
  const paths = useMemo(() => cartPaths(site.id, pack.area), [site.id, pack.area]);
  const uri = frame?.uri ?? previewUrl(site, zoom, pack.area.latitude);
  return (
    <>
      <Tap style={styles.row} onPress={back}>
        <ArrowLeft size={20} color={c.gold} />
        <Txt color={c.lightGold}>Search results</Txt>
      </Tap>
      <Txt variant="heading">{site.name}</Txt>
      <Txt variant="caption" color={c.secondary}>
        GPS and scoring are coming soon. You can explore the map now.
      </Txt>
      <Button icon={Orbit} label="Explore in 3D" onPress={() => scout(index)} />
      <Aerial
        key={uri}
        uri={uri}
        photo={source.photo}
        pack={pack}
        paths={paths}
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
        {pack.naip ? 'USDA NAIP' : 'USGS The National Map'} ·{' '}
        {site.holes ? 'Approximate routes' : 'Course overview'}
        {paths.length > 0 && ' · Approximate cart paths'} · No scoring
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
  detail: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    maxWidth: '66%',
    backgroundColor: c.overlay,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
  },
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
