import { useEvent } from 'expo';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useState, useEffect } from 'react';
import { View, AppState } from 'react-native';
import { Button, Options, Tap, Txt, styles } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { colors as c } from '@/ui/theme';

function prepare(player: VideoPlayer) {
  player.muted = true;
  player.playbackRate = 0.5;
  player.timeUpdateEventInterval = 0.1;
}
function stepVideo(player: VideoPlayer, seconds: number) {
  player.pause();
  player.currentTime = Math.max(0, Math.min(player.duration, player.currentTime + seconds));
}
function Clip({
  player,
  name,
  choose,
  picking,
  loaded,
}: {
  player: VideoPlayer;
  name: string;
  choose: () => void;
  picking: boolean;
  loaded: boolean;
}) {
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: 0,
    bufferedPosition: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Tap
        accessibilityLabel={'Choose swing ' + name}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: c.elevated,
          borderRadius: 10,
        }}
        disabled={picking}
        onPress={choose}
      >
        <Txt color={c.lightGold}>
          {loaded ? 'Replace' : 'Choose'} {name}
        </Txt>
      </Tap>
      {loaded && (
        <>
          <VideoView
            style={{ width: '100%', aspectRatio: 0.62, backgroundColor: c.navy }}
            contentFit="contain"
            player={player}
            nativeControls={false}
            playsInline
          />
          {status === 'error' ? (
            <Txt color={c.danger}>Unable to play this clip.</Txt>
          ) : (
            <Txt variant="caption" style={{ textAlign: 'center' }}>
              {status === 'readyToPlay' ? currentTime.toFixed(2) + ' s' : 'Loading…'}
            </Txt>
          )}
          <View style={styles.between}>
            {[-1, 1].map((direction) => (
              <Tap
                key={direction}
                accessibilityLabel={
                  (direction < 0 ? 'Back' : 'Forward') + ' 0.05 seconds on swing ' + name
                }
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: c.slate,
                  borderRadius: 12,
                }}
                disabled={status !== 'readyToPlay'}
                onPress={() => stepVideo(player, direction * 0.05)}
              >
                <Txt variant="heading">{direction < 0 ? '−' : '+'}</Txt>
              </Tap>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
export function SwingReview({ close }: { close: () => void }) {
  const first = useVideoPlayer(null, prepare);
  const second = useVideoPlayer(null, prepare);
  const [clips, set] = useState([false, false]);
  const [speed, pace] = useState<0.25 | 0.5 | 1>(0.5);
  const [picking, busy] = useState(false);
  const [error, warn] = useState(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        first.pause();
        second.pause();
      }
    });
    return () => sub.remove();
  }, [first, second]);
  const players = [first, second];
  async function choose(index: number) {
    busy(true);
    warn(false);
    players.forEach((p) => p.pause());
    try {
      const { launchImageLibraryAsync } = await import('expo-image-picker');
      const pick = await launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: false });
      if (pick.canceled) return;
      const asset = pick.assets[0];
      if (!asset || asset.type !== 'video' || !asset.uri) throw Error('Invalid clip');
      const player = players[index]!;
      await player.replaceAsync(asset.uri);
      player.muted = true;
      player.playbackRate = speed;
      set((prev) => prev.map((v, i) => i === index || v));
    } catch {
      warn(true);
    } finally {
      busy(false);
    }
  }
  const loaded = players.filter((_, i) => clips[i]);
  return (
    <Sheet title="Compare swings" close={close} busy={picking}>
      <Txt variant="caption" color={c.secondary}>
        Choose short videos from Photos. PinHunter keeps them out of your journal and cloud account.
        Closing this view clears the selection.
      </Txt>
      <View style={[styles.row, { alignItems: 'flex-start' }]}>
        {players.map((player, i) => (
          <Clip
            key={i}
            player={player}
            name={i ? 'B' : 'A'}
            choose={() => choose(i)}
            picking={picking}
            loaded={!!clips[i]}
          />
        ))}
      </View>
      {error && (
        <Txt color={c.danger}>Could not open the video. Choose a local clip and try again.</Txt>
      )}
      {loaded.length > 0 && (
        <>
          <Txt variant="caption" color={c.secondary}>
            Pause, then use − and + to align the swings in 0.05 second steps.
          </Txt>
          <Options
            options={[0.25, 0.5, 1] as const}
            selected={speed}
            label={(n) => n + '×'}
            onSelect={(n) => {
              pace(n);
              players.forEach((p) => {
                p.playbackRate = n;
              });
            }}
          />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Button label="Play" onPress={() => loaded.forEach((p) => p.play())} />
            </View>
            <View style={{ flex: 1 }}>
              <Button secondary label="Pause" onPress={() => loaded.forEach((p) => p.pause())} />
            </View>
          </View>
          <Button
            label="Rewind"
            secondary
            onPress={() =>
              loaded.forEach((p) => {
                p.pause();
                p.currentTime = 0;
              })
            }
          />
        </>
      )}
    </Sheet>
  );
}
