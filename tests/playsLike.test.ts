import assert from 'node:assert/strict';
import { test } from 'node:test';
import { area, mapHoles, toGround } from '../src/features/terrain/land.ts';
import { cards, holesFor } from '../src/features/play/yardages.ts';
import { closestCarry } from '../src/features/play/bag.ts';
import { decode, initialProgress } from '../src/services/progress.ts';
import {
  adjustmentModes,
  defaultAdjustment,
  windArrowDegrees,
  lengthChange,
  playingDistance,
  slopeLabel,
  windEffect,
} from '../src/features/play/playsLike.ts';
import { createWeatherService, readForecast, weatherPoint } from '../src/services/courseWeather.ts';

const from = { x: 100, z: 200 };
const north = { x: 100, z: 100 };
const east = { x: 200, z: 200 };
const flat = { area, heightAt: () => 20 };
const hill = { area, heightAt: ({ z }: { z: number }) => (z === 100 ? 29.144 : 20) };
const period = {
  startTime: '2026-12-20T10:00:00-06:00',
  endTime: '2026-12-20T11:00:00-06:00',
  windSpeed: '10 mph',
  windDirection: 'N',
  temperature: 61,
  temperatureUnit: 'F',
  shortForecast: 'Cloudy',
};
const raw = (...periods: unknown[]) => ({ properties: { periods } });
const start = Date.parse(period.startTime);
const weather = readForecast(raw(period), start);

test('the arrow points downwind in camera space across rotations and compass wraparound', () => {
  assert.equal(windArrowDegrees(weather.from, 0), 180);
  assert.equal(windArrowDegrees(weather.from, Math.PI / 2), 90);
  assert.equal(windArrowDegrees(270, Math.PI / 2), 0);
  assert.equal(windArrowDegrees(270, -Math.PI * 1.5), 0);
  assert.equal(windArrowDegrees(67.5, 0), 247.5);
  assert.equal(windArrowDegrees(0, Math.PI * 2.5), 90);
  assert.equal(windArrowDegrees(90, 0), 270);
});

test('new and existing golfers start with wind and keep an explicit adjustment choice', () => {
  for (const raw of [null, JSON.stringify(initialProgress)]) {
    assert.equal(decode(raw).adjustmentMode ?? defaultAdjustment, 'Slope + wind');
  }
  const saved = (adjustmentMode: unknown) => JSON.stringify({ ...initialProgress, adjustmentMode });
  for (const mode of adjustmentModes) assert.equal(decode(saved(mode)).adjustmentMode, mode);
  for (const invalid of ['Wind', false, null, {}]) assert.throws(() => decode(saved(invalid)));
});

test('slope uses elevation at the two endpoints, preserves horizontal yards and works offline', () => {
  assert.equal(playingDistance(hill, from, north, 150, 'Off', weather), null);
  const up = playingDistance(hill, from, north, 150, 'Slope', weather)!;
  assert.deepEqual(up, {
    yards: 150,
    slopeYards: 10,
    windYards: 0,
    headwind: undefined,
    riseFeet: 30,
    adjusted: 160,
  });
  assert.deepEqual(playingDistance(hill, from, north, 150, 'Slope + wind'), up);
  const down = playingDistance(hill, north, from, 150, 'Slope')!;
  assert.equal(down.adjusted, 140);
  assert.equal(lengthChange(down), '10 yd shorter');
  assert.equal(lengthChange(up), '10 yd longer');
  assert.equal(slopeLabel(down.riseFeet), '30 ft downhill');
  assert.equal(playingDistance(flat, from, from, 0, 'Slope'), null);
  assert.equal(playingDistance(hill, from, { x: -1, z: 2 }, 75, 'Slope'), null);
  assert.equal(playingDistance(hill, from, north, NaN, 'Slope'), null);
});

test('wind is FROM a compass point and projected along the selected shot', () => {
  const up = playingDistance(hill, from, north, 150, 'Slope + wind', weather)!;
  assert.equal(up.adjusted, 175);
  assert.equal(up.windYards, 15);
  const tail = playingDistance(flat, north, from, 200, 'Slope + wind', weather)!;
  assert.equal(tail.adjusted, 190);
  assert.equal(windEffect(tail.headwind!, 10), '10 mph tailwind');
  const cross = playingDistance(flat, from, east, 150, 'Slope + wind', weather)!;
  assert.equal(cross.adjusted, 150);
  assert.equal(windEffect(cross.headwind!, 10), 'Crosswind');
  assert.equal(windEffect(0, 0), 'Calm');
  assert.equal(windEffect(-0.4, 7), '<1 mph tailwind');
  assert.equal(lengthChange(cross), 'No change');
  const diagonal = playingDistance(flat, from, east, 100, 'Slope + wind', {
    ...weather,
    from: 45,
  })!;
  assert.equal(diagonal.adjusted, 107);
  const bag = [
    { name: '9-iron', yards: 150 },
    { name: '7-iron', yards: 175 },
  ];
  assert.equal(closestCarry(bag, up.yards)?.name, '9-iron');
  assert.equal(closestCarry(bag, up.adjusted)?.name, '7-iron');
});

test('all playable holes use the same ground as the map, independent of decorative relief', () => {
  for (const card of cards) {
    const holes = mapHoles(card);
    for (const [i, hole] of holes.entries()) {
      const yards = holesFor(card)[i]!.yards;
      const point = toGround(hole, { x: 0, y: yards }, yards);
      const estimate = playingDistance(hole.land, hole.tee, point, yards, 'Slope')!;
      assert.equal(estimate.yards, yards);
      assert.equal(
        estimate.riseFeet,
        Math.round((hole.land.heightAt(hole.pin) - hole.land.heightAt(hole.tee)) / 0.3048) || 0,
      );
    }
  }
});

test('forecast parsing accepts only the applicable hourly interval and supported units', () => {
  const next = {
    ...period,
    startTime: period.endTime,
    endTime: '2026-12-20T12:00:00-06:00',
    windDirection: 'WNW',
  };
  assert.equal(readForecast(raw(period, next), weather.end).from, 292.5);
  assert.throws(() => readForecast(raw(period), start - 1));
  assert.throws(() => readForecast(raw(period), weather.end));
  for (const invalid of [
    { windDirection: 'unknown' },
    { windSpeed: '10 kph' },
    { windSpeed: '500 mph' },
    { temperatureUnit: 'C' },
    { temperature: null },
    { endTime: 'invalid' },
    { shortForecast: 5 },
  ])
    assert.throws(() => readForecast(raw({ ...period, ...invalid }), start));
  assert.throws(() => readForecast(null, start));
});

test('weather lookup uses the public course center, caches by course and rejects unexpected hosts', async () => {
  const grid = 'https://api.weather.gov/gridpoints/OAX/81,55/forecast/hourly';
  const now = Date.now();
  const urls: string[] = [];
  const request: typeof fetch = async (input, init) => {
    const url = String(input);
    urls.push(url);
    assert.ok(init?.signal);
    return Response.json(
      url === grid
        ? raw({
            ...period,
            startTime: new Date(now - 5000).toISOString(),
            endTime: new Date(now + 60000).toISOString(),
          })
        : { properties: { forecastHourly: grid } },
    );
  };
  const service = createWeatherService(request);
  const signal = new AbortController().signal;
  const first = await service(area, signal);
  assert.equal(await service({ ...area }, signal), first);
  assert.equal(weatherPoint(area), '41.156,-95.996');
  assert.deepEqual(urls, ['https://api.weather.gov/points/41.156,-95.996', grid]);
  await service({ ...area, west: area.west + 1 }, signal);
  assert.equal(urls.length, 4);
  const broken = createWeatherService(async () =>
    Response.json({
      properties: { forecastHourly: 'https://example.com/gridpoints/OAX/81,55/forecast/hourly' },
    }),
  );
  await assert.rejects(broken(area, signal), /Unknown forecast grid/);
  const offline = createWeatherService(async () => new Response(null, { status: 503 }));
  await assert.rejects(offline(area, signal), /Forecast unavailable/);
});
