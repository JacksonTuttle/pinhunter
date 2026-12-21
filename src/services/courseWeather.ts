// The only location available to the forecast service is the published map extent.
export type CourseBounds = { west: number; north: number; latitude: number; longitude: number };
export interface CourseForecast {
  start: number;
  end: number;
  mph: number;
  from: number;
  direction: string;
  fahrenheit: number;
  sky: string;
}

const compass = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
];

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid forecast');
  return value as Record<string, unknown>;
}

export function readForecast(raw: unknown, now: number): CourseForecast {
  const { periods } = record(record(raw).properties);
  if (!Array.isArray(periods)) throw new Error('Missing forecast periods');
  for (const entry of periods) {
    const p = record(entry);
    if (typeof p.startTime !== 'string' || typeof p.endTime !== 'string') continue;
    const start = Date.parse(p.startTime),
      end = Date.parse(p.endTime);
    if (!(start <= now && now < end && end - start <= 3600000)) continue;
    const speed = typeof p.windSpeed === 'string' && /^(\d{1,3}) mph$/.exec(p.windSpeed);
    const direction = typeof p.windDirection === 'string' ? p.windDirection : '';
    const index = compass.indexOf(direction);
    if (
      !speed ||
      index < 0 ||
      Number(speed[1]) > 200 ||
      p.temperatureUnit !== 'F' ||
      typeof p.temperature !== 'number' ||
      !Number.isFinite(p.temperature) ||
      typeof p.shortForecast !== 'string' ||
      !p.shortForecast.trim() ||
      p.shortForecast.length > 180
    )
      break;
    return {
      start,
      end,
      mph: Number(speed[1]),
      from: index * 22.5,
      direction,
      fahrenheit: p.temperature,
      sky: p.shortForecast,
    };
  }
  throw new Error('No current hourly forecast');
}

export function weatherPoint(area: CourseBounds) {
  return (
    (area.north - area.latitude / 2).toFixed(3) + ',' + (area.west + area.longitude / 2).toFixed(3)
  );
}

export function createWeatherService(request: typeof fetch = fetch) {
  const grid = new Map<string, string>();
  const cache = new Map<string, CourseForecast>();
  async function load(url: string, signal: AbortSignal): Promise<unknown> {
    const response = await request(url, {
      signal,
      headers: {
        Accept: 'application/geo+json',
        'User-Agent': 'PinHunter (https://github.com/JacksonTuttle/pinhunter)',
      },
    });
    if (!response.ok) throw new Error('Forecast unavailable');
    return response.json();
  }
  return async function courseWeather(area: CourseBounds, signal: AbortSignal) {
    const key = weatherPoint(area);
    const cached = cache.get(key);
    if (cached && cached.start <= Date.now() && Date.now() < cached.end) return cached;
    let url = grid.get(key);
    if (!url) {
      const result = await load('https://api.weather.gov/points/' + key, signal);
      const hourly = record(record(result).properties).forecastHourly;
      if (
        typeof hourly !== 'string' ||
        !/^https:\/\/api\.weather\.gov\/gridpoints\/[A-Z]{3}\/\d+,\d+\/forecast\/hourly$/.test(
          hourly,
        )
      )
        throw new Error('Unknown forecast grid');
      url = hourly;
      grid.set(key, url);
    }
    const result = readForecast(await load(url, signal), Date.now());
    cache.set(key, result);
    return result;
  };
}

export const courseWeather = createWeatherService();
