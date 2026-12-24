import { useIsFocused } from 'expo-router';
import type { MappedHole } from './land';
import {
  Component,
  useLayoutEffect,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { ActivityIndicator, AppState, Platform, StyleSheet, View } from 'react-native';
import { colors } from '@/ui/theme';
import { createRenderer, type Renderer } from './render';
import type { Frame } from './camera';

class GraphicsBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Surface({
  frame,
  hole,
  contours = 0,
  onReady,
  onFail,
}: {
  hole?: MappedHole;
  contours?: number;
  frame: Frame;
  onFail: () => void;
  onReady?: () => void;
}) {
  const [gl, setGl] = useState<ExpoWebGLRenderingContext | null>(null);
  const renderer = useRef<Renderer>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!gl) return;
    let cancelled = false;
    void createRenderer(gl, () => cancelled, frame.land)
      .then((scene) => {
        if (cancelled || !scene) return;
        renderer.current = scene;
        setReady(true);
        onReady?.();
      })
      .catch(() => {
        if (!cancelled) onFail();
      });
    return () => {
      cancelled = true;
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [gl, onFail, onReady, frame.land]);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(onFail, 18000);
    return () => clearTimeout(timer);
  }, [ready, onFail]);
  const focused = useIsFocused();
  const draw = useEffectEvent(() => {
    if (!focused || AppState.currentState !== 'active') return;
    try {
      renderer.current?.draw(frame, hole, contours);
    } catch {
      onFail();
    }
  });
  useLayoutEffect(() => {
    if (ready) draw();
  }, [frame, ready, hole, contours, focused]);
  // On iOS the GL drawable can finish resizing after the React layout pass.
  // Redraw with the latest camera after a window size change.
  useEffect(() => {
    if (!ready || Platform.OS !== 'ios') return;
    const redraw = setTimeout(() => draw(), 220);
    return () => clearTimeout(redraw);
  }, [frame.width, frame.height, ready]);
  // Expo's web canvas resizes after the layout draw and clears the framebuffer.
  useEffect(() => {
    if (!ready || Platform.OS !== 'web' || !(gl?.canvas instanceof HTMLCanvasElement)) return;
    const observer = new MutationObserver(() => draw());
    observer.observe(gl.canvas, { attributes: true, attributeFilter: ['width', 'height'] });
    return () => observer.disconnect();
  }, [gl, ready]);
  useEffect(() => {
    if (!ready) return;
    const listener = AppState.addEventListener('change', (status) => {
      if (status === 'active') draw();
    });
    return () => listener.remove();
  }, [ready]);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, width: frame.width, height: frame.height }}
    >
      <GraphicsBoundary onFail={onFail}>
        <GLView style={StyleSheet.absoluteFill} onContextCreate={setGl} msaaSamples={0} />
      </GraphicsBoundary>
      {!ready && (
        <ActivityIndicator
          color={colors.gold}
          accessibilityLabel="Loading terrain"
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}
