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
  // For the elevated stops keep a clear view from the camera to the golfer.
  golfer?: Ground;
  // Blend the anchored eye into an ordinary orbit during camera transitions.
  player?: number;
  lens?: number;
  headerLift?: number;
  offsetY?: number;
  greenOrbit?: number;
  focus: Ground;
  yaw: number;
  pitch: number;
  range: number;
}
export type Stop = 'Hole' | 'Tee' | 'Green' | 'Ball' | 'Player';
export const playerRange = 5.8;
const playerPitch = (7 * Math.PI) / 180;
const eyeHeight = 1.75;
export const degrees = Math.PI / 180;

export function bounded(c: Camera): Camera {
  const { area } = c.land;
  if (c.player === 1) {
    return {
      ...c,
      focus: { x: clamp(c.focus.x, 0, area.width), z: clamp(c.focus.z, 0, area.depth) },
      range: clamp(c.range, playerRange * 0.5, playerRange * 1.25),
      pitch: clamp(c.pitch, -6 * degrees, 48 * degrees),
    };
  }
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
function clearRidge(camera: Camera, from: Ground, hole: MappedHole, aim: Ground) {
  const { pin } = hole;
  // Close to the green, keep enough separation on screen to aim short shots.
  const longView = separation(from, pin) > camera.range * 1.5;
  const targets = longView
    ? [pin, ...[0.5, 0.625, 0.75].map((t) => interpolate(from, pin, t))]
    : [pin];
  // A dogleg can put a landing well off the straight tee-to-pin line.
  // Probe the edges of the landing corridor as well as the selected spot.
  if (longView && separation(from, hole.tee) < 1) {
    for (const fraction of [0.5, 0.65, 0.8]) {
      const center = along(hole, fraction);
      for (const side of [-10, 10]) {
        targets.push({
          x: center.x + side * 0.9144 * Math.cos(hole.bearing),
          z: center.z + side * 0.9144 * Math.sin(hole.bearing),
        });
      }
    }
  }
  if (aim !== pin && separation(from, aim) > 1) targets.push(aim);
  let next = camera;
  for (let i = 0; i < (longView ? 13 : 6); i++) {
    const frame = cameraFrame(next, 1, 1);
    const clear = targets.every((point) => {
      const p = frame.project(point);
      const hit = frame.pick(p.x, p.y);
      return hit && separation(hit, point) < 0.5;
    });
    if (clear) break;
    // On steep holes, backing away at the same angle can leave the
    // approach hidden even from beyond the tee. Look over the ridge.
    next = {
      ...next,
      range: next.range * 1.14,
      pitch: next.pitch + (next.range > 120 ? 2 * degrees : 0),
    };
  }
  return { ...next, golfer: from, headerLift: next.pitch > camera.pitch ? 1 : undefined };
}
export function preset(h: MappedHole, stop: Stop, ball: Ground = h.tee, target = h.pin): Camera {
  const length = separation(h.tee, h.pin);
  const base = { land: h.land, yaw: h.bearing, pitch: 34 * degrees };
  if (stop === 'Player') {
    const facing = separation(ball, target) > 1 ? target : h.pin;
    const yaw = separation(ball, facing) > 1 ? heading(ball, facing) : h.bearing;
    return { land: h.land, focus: ball, yaw, range: playerRange, pitch: playerPitch, player: 1 };
  }
  if (stop === 'Hole')
    return { ...base, focus: interpolate(h.tee, h.pin, 0.34), range: length * 0.86 };
  if (stop === 'Green')
    return { ...base, focus: h.pin, range: 75, pitch: 55 * degrees, greenOrbit: 1 };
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
      h,
      target,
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
    h,
    target,
  );
}

// GPS has controls above and below the terrain. Fit both points in the available
// strip using the projection itself so the flag, picking rays and golfer stay aligned.
export function gpsBallView(
  hole: MappedHole,
  position: Ground,
  target: Ground,
  width: number,
  height: number,
  top: number,
): Camera {
  const camera = preset(hole, 'Ball', position, target);
  const { project } = cameraFrame({ ...camera, headerLift: 0 }, width, height, top);
  const ball = project(position);
  const pin = project(hole.pin);
  const upper = Math.min(height * 0.41, top + 100);
  const lower = height - Math.min(height * 0.32, 93);
  const high = Math.min(ball.y, pin.y),
    low = Math.max(ball.y, pin.y);
  const lens = Math.max(1, (low - high) / (lower - upper));
  const offset = clamp(
    0,
    upper - height / 2 - (high - height / 2) / lens,
    lower - height / 2 - (low - height / 2) / lens,
  );
  return { ...camera, headerLift: 0, lens, offsetY: offset / height };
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

// Size the Green preset once against the stable map viewport. Sliding the
// score panel later must not change the camera or shift a landing target.
export function greenView(
  hole: MappedHole,
  width: number,
  height: number,
  top: number,
  playing: boolean,
) {
  const green = preset(hole, 'Green');
  if (!hole.green || !hole.land.detail) return green;
  const camera = {
    ...green,
    range: clamp(height / 13, 36, green.range),
    headerLift: playing ? 1 : 0,
    lens: 1,
  };
  const side = Math.min(67, width * 0.19);
  const above = Math.min(top + (playing ? 100 : 64), height * 0.33);
  const below = height - (playing ? 30 : 100);
  // Widen the lens only on unusually large greens. Moving farther than
  // the full-strength contour range would also fade the slope markings.
  for (let step = 0; step < 20; step++) {
    const { project } = cameraFrame(camera, width, height, top);
    if (
      hole.boundary.every((p) => {
        const { x, y } = project(p);
        return x >= side && x <= width - side && y >= above && y <= below;
      })
    )
      break;
    if (camera.range < green.range) camera.range = Math.min(green.range, camera.range * 1.08);
    else camera.lens *= 1.08;
  }
  return camera;
}

// Reveal the mapped green only when it occupies a useful part of the view.
// Preview grids are too coarse for green contours.
export function greenRelief(camera: Camera, hole: MappedHole) {
  if (!hole.green || !hole.land.detail || camera.player === 1) return 0;
  const near = clamp((125 - camera.range) / 45, 0, 1);
  const centered = clamp((42 - separation(camera.focus, hole.mappedCenter ?? hole.pin)) / 22, 0, 1);
  return near * centered * clamp((camera.pitch / degrees - 18) / 14, 0, 1);
}

function liftFor(camera: Camera) {
  return camera.headerLift ?? clamp((34 - camera.pitch / degrees) / 12, 0, 1);
}

function lensFor(camera: Camera) {
  return camera.player === 1 ? camera.range / playerRange : (camera.lens ?? 1);
}
export function transition(a: Camera, b: Camera, t: number): Camera {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const turn = b.yaw - a.yaw;
  return {
    land: b.land,
    golfer: a.golfer && b.golfer ? interpolate(a.golfer, b.golfer, t) : (a.golfer ?? b.golfer),
    player: mix(a.player ?? 0, b.player ?? 0, t),
    lens: mix(lensFor(a), lensFor(b), t),
    headerLift: mix(liftFor(a), liftFor(b), t),
    offsetY: mix(a.offsetY ?? 0, b.offsetY ?? 0, t),
    greenOrbit: mix(a.greenOrbit ?? 0, b.greenOrbit ?? 0, t),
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
  const m = (c.range * (c.lens ?? 1)) / height;
  const side = -dx * m,
    forward = (dy * m) / Math.max(0.25, Math.sin(c.pitch));
  const co = Math.cos(c.yaw),
    si = Math.sin(c.yaw);
  return bounded({
    ...c,
    focus: { x: c.focus.x + side * co + forward * si, z: c.focus.z + side * si - forward * co },
  });
}

export function cameraFrame(
  c: Camera,
  width: number,
  height: number,
  top = 0,
  canvasHeight = height,
) {
  const { focus: f, yaw, pitch, range } = c;
  const { area, surfaceAt: heightAt } = c.land;
  const ground = heightAt(f);
  const player = c.player ?? 0;
  // At eye level pinch changes field of view. The same ray math still applies,
  // and a downhill lie cannot put the viewpoint underground.
  let reach = mix(range * Math.cos(pitch), playerRange, player);
  // Look past the ball from slightly to one side. A shot seen straight down
  // its axis collapses into one vertical line and obscures the flag.
  const shoulder = player * Math.min(0.8, (playerRange * 0.17 * width) / height);
  const sideX = shoulder * Math.cos(yaw),
    sideZ = shoulder * Math.sin(yaw);
  const sx = Math.sin(yaw),
    sz = Math.cos(yaw);
  let x = f.x + sideX - reach * sx;
  let z = f.z + sideZ + reach * sz;
  let orbitHeight = ground + Math.sin(pitch) * range;
  // A steep bank behind the green can cross the sightline as the golfer
  // orbits. Raise only the close orbit, keeping its focus fixed on the turf.
  const clearanceWeight = (c.greenOrbit ?? 0) * clamp((45 - pitch / degrees) / 12, 0, 1);
  if (clearanceWeight) {
    let clearHeight = orbitHeight;
    // At the Green preset this is just over a metre between samples.
    const samples = 64;
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const bank = heightAt({ x: mix(f.x, x, t), z: mix(f.z, z, t) });
      clearHeight = Math.max(clearHeight, ground + (bank - ground) / t + eyeHeight);
    }
    orbitHeight = mix(orbitHeight, clearHeight, clearanceWeight);
  }
  let y = orbitHeight;
  let lens = lensFor(c);
  if (player) {
    let standing = heightAt({ x, z }) + eyeHeight;
    // A raised tee or a bunker lip can hide the ball. Step closer while
    // keeping the eye the same height above the surface underfoot.
    while (reach > 3 && reach < playerRange + 1 && standing < ground + 0.95) {
      reach -= 0.5;
      x = f.x + sideX - reach * sx;
      z = f.z + sideZ + reach * sz;
      standing = heightAt({ x, z }) + eyeHeight;
    }
    y = Math.max(standing, mix(orbitHeight, standing, player));
    // Leave room for the toolbar below the ball on downhill lies.
    const slope = Math.atan2(standing - ground, reach) - playerPitch;
    lens *= mix(1, clamp(Math.tan(slope) / 0.215, 1, 2.2), player);
  }
  const eye = vec3.fromValues(x, y, z);
  const look = player ? y - reach * Math.tan(pitch) : ground;
  const view = mat4.lookAt(mat4.create(), eye, [f.x + sideX, look, f.z + sideZ], [0, 1, 0]);
  const far =
    c.wholeCourse || c.land.preview ? Math.max(2800, area.width * 2.5, area.depth * 2.5) : 2800;
  const projection = mat4.perspective(
    mat4.create(),
    2 * Math.atan(0.5 * lens),
    width / height,
    1,
    far,
  );
  // Leave space below the header at the lower tee and ball angles. Put the
  // offset in the matrix so rendering, picking and the flag always agree.
  const lowAngle = clamp((34 - pitch / degrees) / 12, 0, 1);
  const headerLift = liftFor(c);
  projection[9] =
    (c.offsetY ?? 0) * 2 +
    (1 - player) * headerLift * 2 * clamp((top + 89) / height - 0.155, 0, 0.1);
  // Extend the frustum below the shot, keeping screen coordinates above
  // the score panel identical for the GPU, overlays and touch rays.
  const fraction = height / canvasHeight;
  projection[5] *= fraction;
  projection[9] = (1 + projection[9]) * fraction - 1;
  const matrix = mat4.multiply(mat4.create(), projection, view);
  function project(p: Ground, up = 0) {
    const v = vec3.transformMat4(vec3.create(), [p.x, heightAt(p) + up, p.z], matrix);
    return {
      x: (v[0] + 1) * width * 0.5,
      y: (1 - v[1]) * canvasHeight * 0.5,
      visible: v[2] > -1 && v[2] < 1,
    };
  }
  function pick(x: number, y: number): Ground | null {
    // Rotate a camera-space direction back into world space. Subtracting two
    // nearby Float32 world points loses precision on long, low-angle shots.
    const right = ((x / width) * 2 - 1) / projection[0];
    const up = (1 - (y / canvasHeight) * 2 + projection[9]) / projection[5];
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
  // Trees in the shot direction stay visible. Only clear a narrow corridor
  // behind the golfer when the camera backs away to look over a ridge.
  const clearance = lowAngle * (1 - player);
  const goal = clearance && c.golfer && project(c.golfer).visible ? c.golfer : undefined;
  const sightX = goal ? (goal.x - eye[0]) * clearance : 0;
  const sightZ = goal ? (goal.z - eye[2]) * clearance : 0;
  const foreground = mix(Math.min(39, reach * 0.59) * lowAngle, playerRange + 1, player);
  return {
    width,
    height: canvasHeight,
    pixelScale: lens / height,
    land: c.land,
    matrix,
    eye,
    foreground,
    sightX,
    sightZ,
    project,
    pick,
  };
}
export type Frame = ReturnType<typeof cameraFrame>;
