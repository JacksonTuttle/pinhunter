import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';
import type { Camera } from './camera';
import { cameraGesture } from './controls';

type Options = {
  camera: Camera;
  height: number;
  flat?: boolean;
  flying?: boolean;
  onStart?: () => void;
  onMove: (next: Camera) => void;
  onTap: (event: GestureResponderEvent) => void;
};

export function useCameraGestures({
  camera,
  height,
  flat,
  flying,
  onStart,
  onMove,
  onTap,
}: Options) {
  const active = useRef<{
    gesture: ReturnType<typeof cameraGesture>;
    started: number;
    allowTap: boolean;
  } | null>(null);

  function begin({ nativeEvent: e }: GestureResponderEvent) {
    if (!e.touches.length) return;
    onStart?.();
    active.current = {
      gesture: cameraGesture(camera, e.touches, height, flat),
      started: e.timestamp,
      allowTap: !flying,
    };
  }

  function change({ nativeEvent: e }: GestureResponderEvent) {
    const next = active.current?.gesture.update(e.touches);
    if (next) onMove(next);
  }

  function finish(event: GestureResponderEvent) {
    const state = active.current;
    active.current = null;
    const e = event.nativeEvent;
    if (state?.allowTap && state.gesture.isTap(e, e.timestamp - state.started)) onTap(event);
  }

  return {
    onStartShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: begin,
    onResponderStart: change,
    onResponderEnd: change,
    onResponderMove: change,
    onResponderRelease: finish,
    onResponderTerminate: () => {
      active.current = null;
    },
  };
}
