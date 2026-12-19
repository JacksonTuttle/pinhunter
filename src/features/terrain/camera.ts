import { mat4, vec3 } from 'gl-matrix';
import {
  type Land,
  clamp,
  heading,
  interpolate,
  mix,
  separation,
  along,
  type Ground,
  type MappedHole,
} from './land.ts';

export interface Camera {
  land: Land;
  focus: Ground;
  yaw: number;
  pitch: number;
  range: number;
}
export type Stop = 'Hole' | 'Tee' | 'Green' | 'Ball';
export const degrees = Math.PI / 180;

export function bounded(c: Camera): Camera {
  const { area } = c.land;
  return {
    land: c.land,
    focus: { x: clamp(c.focus.x, 90, area.width - 90), z: clamp(c.focus.z, 90, area.depth - 90) },
    range: clamp(c.range, 28, 680),
    pitch: clamp(c.pitch, 18 * degrees, 86 * degrees),
    yaw: c.yaw,
  };
}
export function preset(h: MappedHole, stop: Stop, ball: Ground = h.tee): Camera {
  const length = separation(h.tee, h.pin);
  const base = { land: h.land, yaw: h.bearing, pitch: 42 * degrees };
  if (stop === 'Hole')
    return { ...base, focus: interpolate(h.tee, h.pin, 0.3), range: length * 0.94 };
  if (stop === 'Green') return { ...base, focus: h.pin, range: 75, pitch: 55 * degrees };
  if (stop === 'Ball') {
    const remaining = separation(ball, h.pin);
    return {
      land: h.land,
      yaw: remaining > 1 ? heading(ball, h.pin) : h.bearing,
      pitch: 36 * degrees,
      focus: interpolate(ball, h.pin, 0.27),
      range: Math.max(35, remaining * 1.12),
    };
  }
  const from = h.tee;
  return {
    ...base,
    focus: interpolate(from, h.pin, Math.min(0.3, 35 / Math.max(1, separation(from, h.pin)))),
    range: 93,
    pitch: 26 * degrees,
  };
}

// Reframe doglegs and short screens without changing the actual hole path.
export function overview(h: MappedHole, width: number, height: number, top: number) {
  let camera = preset(h, 'Hole');
  const safeTop = Math.min(top + 90, height * 0.32);
  const safeBottom = Math.min(98, height * 0.27);
  for (let n = 0; n < 12; n++) {
    const { project } = cameraFrame(camera, width, height);
    const points = h.path.map((p) => project(p));
    const xs = points.map((p) => p.x);
    const left = Math.min(...xs),
      right = Math.max(...xs);
    const fits =
      left >= 68 &&
      right <= width - 68 &&
      points[0]!.y <= height - safeBottom &&
      points.at(-1)!.y >= safeTop;
    if (fits) break;
    camera = pan(camera, (width - right - left) * 0.4, 0, height);
    camera = { ...camera, range: camera.range * 1.055 };
  }
  return camera;
}

export function transition(a: Camera, b: Camera, t: number): Camera {
  const turn = b.yaw - a.yaw;
  return {
    land: b.land,
    focus: interpolate(a.focus, b.focus, t),
    yaw: a.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * t,
    pitch: mix(a.pitch, b.pitch, t),
    range: mix(a.range, b.range, t),
  };
}
export function flight(h: MappedHole, t: number, base = preset(h, 'Hole')): Camera {
  const glide = {
    land: h.land,
    focus: along(h, t),
    yaw: h.bearing + Math.sin(2 * Math.PI * t) * 0.22,
    range: clamp(h.length * 0.29, 65, 128),
    pitch: 31 * degrees,
  };
  return t < 0.21
    ? transition(base, glide, t / 0.21)
    : t > 0.75
      ? transition(glide, preset(h, 'Green'), (t - 0.75) / 0.25)
      : glide;
}
export function pan(c: Camera, dx: number, dy: number, height: number): Camera {
  const m = c.range / height;
  const side = -dx * m,
    forward = (dy * m) / Math.sin(c.pitch);
  const co = Math.cos(c.yaw),
    si = Math.sin(c.yaw);
  return bounded({
    ...c,
    focus: { x: c.focus.x + side * co + forward * si, z: c.focus.z + side * si - forward * co },
  });
}

export function cameraFrame(c: Camera, width: number, height: number) {
  const { focus: f, yaw, pitch, range } = c;
  const { area, heightAt } = c.land;
  const ground = heightAt(f);
  const reach = range * Math.cos(pitch);
  const eye = vec3.fromValues(
    f.x - reach * Math.sin(yaw),
    ground + Math.sin(pitch) * range,
    f.z + reach * Math.cos(yaw),
  );
  const view = mat4.lookAt(mat4.create(), eye, [f.x, ground, f.z], [0, 1, 0]);
  const projection = mat4.perspective(mat4.create(), 2 * Math.atan(0.5), width / height, 1, 2800);
  const matrix = mat4.multiply(mat4.create(), projection, view);
  function project(p: Ground, up = 0) {
    const v = vec3.transformMat4(vec3.create(), [p.x, heightAt(p) + up, p.z], matrix);
    return {
      x: (v[0] + 1) * width * 0.5,
      y: (1 - v[1]) * height * 0.5,
      visible: v[2] > -1 && v[2] < 1,
    };
  }
  function pick(x: number, y: number): Ground | null {
    const inv = mat4.invert(mat4.create(), matrix);
    if (!inv) return null;
    const q = vec3.transformMat4(
      vec3.create(),
      [(x / width) * 2 - 1, 1 - (y / height) * 2, 0],
      inv,
    );
    const ray = vec3.normalize(vec3.create(), vec3.subtract(q, q, eye));
    const at = (d: number) => ({ x: eye[0] + d * ray[0], z: eye[2] + d * ray[2] });
    const above = (d: number) => eye[1] + ray[1] * d > heightAt(at(d));
    for (let end = 4; end < 2600; end += 4) {
      if (above(end)) continue;
      let left = end - 4,
        right = end;
      for (let i = 0; i < 12; i++) {
        const m = (left + right) / 2;
        if (above(m)) left = m;
        else right = m;
      }
      const hit = at(right);
      return hit.x > 0 && hit.x < area.width && hit.z > 0 && hit.z < area.depth ? hit : null;
    }
    return null;
  }
  return { width, height, land: c.land, matrix, eye, project, pick };
}
export type Frame = ReturnType<typeof cameraFrame>;
