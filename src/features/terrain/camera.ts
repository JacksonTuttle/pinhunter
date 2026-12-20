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
  wholeCourse?: boolean;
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
    ...c,
    focus: { x: clamp(c.focus.x, 90, area.width - 90), z: clamp(c.focus.z, 90, area.depth - 90) },
    range: clamp(
      c.range,
      28,
      c.wholeCourse || c.land.preview ? Math.max(area.width, area.depth) * 1.1 : 680,
    ),
    pitch: clamp(c.pitch, 18 * degrees, 86 * degrees),
  };
}
// A visible pin can still have a ridge hiding the approach (Quarry Oaks 9).
// Keep the tee and ball presets low unless terrain blocks the line of play.
function clearRidge(camera: Camera, from: Ground, pin: Ground) {
  // Close to the green, keep enough separation on screen to aim short shots.
  const longView = separation(from, pin) > camera.range * 1.5;
  const targets = longView
    ? [pin, ...[0.5, 0.625, 0.75].map((t) => interpolate(from, pin, t))]
    : [pin];
  let next = camera;
  for (let i = 0; i < (longView ? 10 : 6); i++) {
    const frame = cameraFrame(next, 1, 1);
    const clear = targets.every((point) => {
      const p = frame.project(point);
      const hit = frame.pick(p.x, p.y);
      return hit && separation(hit, point) < 0.5;
    });
    if (clear) break;
    next = { ...next, range: next.range * 1.14 };
  }
  return next;
}
export function preset(h: MappedHole, stop: Stop, ball: Ground = h.tee): Camera {
  const length = separation(h.tee, h.pin);
  const base = { land: h.land, yaw: h.bearing, pitch: 34 * degrees };
  if (stop === 'Hole')
    return { ...base, focus: interpolate(h.tee, h.pin, 0.34), range: length * 0.86 };
  if (stop === 'Green') return { ...base, focus: h.pin, range: 75, pitch: 55 * degrees };
  if (stop === 'Ball') {
    const remaining = separation(ball, h.pin);
    const range = clamp(remaining * 0.78, 35, 102);
    return clearRidge(
      {
        land: h.land,
        yaw: remaining > 1 ? heading(ball, h.pin) : h.bearing,
        pitch: 21 * degrees,
        focus: interpolate(ball, h.pin, Math.min(0.36, (range * 0.36) / Math.max(1, remaining))),
        range,
      },
      ball,
      h.pin,
    );
  }
  const from = h.tee;
  return clearRidge(
    {
      ...base,
      focus: interpolate(from, h.pin, Math.min(0.3, 23 / Math.max(1, separation(from, h.pin)))),
      range: 67,
      pitch: 19 * degrees,
    },
    from,
    h.pin,
  );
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
    pitch: 24 * degrees,
  };
  return t < 0.21
    ? transition(base, glide, t / 0.21)
    : t > 0.75
      ? transition(glide, preset(h, 'Green'), (t - 0.75) / 0.25)
      : glide;
}

// The animation clock eases at both ends. Keep the return in the same
// animation so pausing or changing holes cancels the entire sequence.
export function flyover(hole: MappedHole, from: Camera, opening: Camera) {
  const green = preset(hole, 'Green');
  const tee = preset(hole, 'Tee');
  return (t: number) => {
    if (t < 0.1) return transition(from, opening, t / 0.1);
    if (t < 0.94) return flight(hole, (t - 0.1) / 0.84, opening);
    if (t < 0.97) return green;
    if (t >= 1) return tee;
    // Ease out of the green view and lift above the fairway on the way back.
    const progress = (t - 0.97) / 0.03;
    const back = transition(green, tee, progress * progress);
    back.range += Math.sin(Math.PI * progress * progress) * hole.length * 0.2;
    return back;
  };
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

export function cameraFrame(c: Camera, width: number, height: number, top = 0) {
  const { focus: f, yaw, pitch, range } = c;
  const { area, surfaceAt: heightAt } = c.land;
  const ground = heightAt(f);
  const reach = range * Math.cos(pitch);
  const eye = vec3.fromValues(
    f.x - reach * Math.sin(yaw),
    ground + Math.sin(pitch) * range,
    f.z + reach * Math.cos(yaw),
  );
  const view = mat4.lookAt(mat4.create(), eye, [f.x, ground, f.z], [0, 1, 0]);
  const far =
    c.wholeCourse || c.land.preview ? Math.max(2800, area.width * 2.5, area.depth * 2.5) : 2800;
  const projection = mat4.perspective(mat4.create(), 2 * Math.atan(0.5), width / height, 1, far);
  // Leave space below the header at the lower tee and ball angles. Put the
  // offset in the matrix so rendering, picking and the flag always agree.
  const lowAngle = clamp((34 - pitch / degrees) / 12, 0, 1);
  projection[9] = lowAngle * 2 * clamp((top + 89) / height - 0.155, 0, 0.1);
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
    // Rotate a camera-space direction back into world space. Subtracting two
    // nearby Float32 world points loses precision on long, low-angle shots.
    const right = ((x / width) * 2 - 1) / projection[0];
    const up = (1 - (y / height) * 2 + projection[9]) / projection[5];
    const ray = vec3.normalize(vec3.create(), [
      right * view[0] + up * view[1] - view[2],
      right * view[4] + up * view[5] - view[6],
      right * view[8] + up * view[9] - view[10],
    ]);
    const at = (d: number) => ({ x: eye[0] + d * ray[0], z: eye[2] + d * ray[2] });
    const clearance = (d: number) => eye[1] + ray[1] * d - heightAt(at(d));
    // Resolve narrow bunker lips before the ray can pass through a bank.
    let left = 0;
    let above = clearance(left);
    while (left < far) {
      let right = left + (above < 6 ? 0.4 : 4);
      above = clearance(right);
      if (above > 0) {
        left = right;
        continue;
      }
      for (let i = 0; i < 12; i++) {
        const m = (left + right) / 2;
        if (clearance(m) > 0) left = m;
        else right = m;
      }
      const hit = at(right);
      return hit.x > 0 && hit.x < area.width && hit.z > 0 && hit.z < area.depth ? hit : null;
    }
    return null;
  }
  const foreground = Math.min(39, reach * 0.59) * lowAngle;
  return { width, height, land: c.land, matrix, eye, foreground, project, pick };
}
export type Frame = ReturnType<typeof cameraFrame>;
