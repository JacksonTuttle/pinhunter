import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { courseWeather, type CourseBounds, type CourseForecast } from '@/services/courseWeather';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Button, Options, Tap, Txt, styles } from '@/ui/components';
import { ChevronRight } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c, space } from '@/ui/theme';
import type { Ground, Land } from '../terrain/land';
import { closestCarry } from './bag';
import {
  lengthChange,
  playingDistance,
  windEffect,
  slopeLabel,
  type AdjustmentMode,
  type PlayingDistance,
} from './playsLike';

interface Conditions {
  mode: AdjustmentMode;
  choose: (mode: AdjustmentMode) => void;
  weather?: CourseForecast;
  failed: boolean;
  retry: () => void;
}

const ConditionsContext = createContext<Conditions | null>(null);

// The choice lasts for this visit. Forecast requests never receive player coordinates.
export function ConditionsProvider({
  area,
  children,
}: {
  area: CourseBounds;
  children: ReactNode;
}) {
  const focused = useIsFocused();
  const [mode, choose] = useState<AdjustmentMode>('Off');
  const [attempt, refresh] = useState(0);
  const [forecast, setForecast] = useState<CourseForecast | 'failed'>();
  useEffect(() => {
    if (mode !== 'Slope + wind' || !focused) return;
    let request: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function clear() {
      clearTimeout(timer);
      request?.abort();
      request = undefined;
    }
    function reload() {
      setForecast(undefined);
      load();
    }
    function load() {
      clear();
      if (AppState.currentState !== 'active') return;
      const controller = new AbortController();
      request = controller;
      timer = setTimeout(() => {
        controller.abort();
        setForecast('failed');
      }, 10000);
      courseWeather(area, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          clearTimeout(timer);
          setForecast(result);
          timer = setTimeout(reload, Math.max(1, result.end - Date.now()));
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          clearTimeout(timer);
          setForecast('failed');
        });
    }
    load();
    const subscription = AppState.addEventListener('change', reload);
    return () => {
      subscription.remove();
      clear();
      setForecast(undefined);
    };
  }, [area, mode, attempt, focused]);
  return (
    <ConditionsContext.Provider
      value={{
        mode,
        choose,
        weather: forecast === 'failed' ? undefined : forecast,
        failed: forecast === 'failed',
        retry: () => refresh((n) => n + 1),
      }}
    >
      {children}
    </ConditionsContext.Provider>
  );
}

export function usePlayingDistance(
  land: Land,
  from: Ground | undefined,
  to: Ground | undefined,
  yards: number,
) {
  const conditions = useContext(ConditionsContext);
  return conditions && from && to
    ? playingDistance(land, from, to, yards, conditions.mode, conditions.weather)
    : null;
}

function signed(value: number) {
  return (value > 0 ? '+' : '') + value + ' yd';
}

export function AdjustmentSummary({ estimate }: { estimate: PlayingDistance | null }) {
  if (!estimate) return null;
  return (
    <View style={[styles.between, { flexWrap: 'wrap' }]}>
      <Txt variant="strong" color={c.lightGold}>
        Plays like ≈{estimate.adjusted} yd
      </Txt>
      <Txt variant="caption" color={c.secondary}>
        {lengthChange(estimate)}
      </Txt>
    </View>
  );
}

export function PlaysLikeRow({
  estimate,
  center = false,
}: {
  estimate: PlayingDistance | null;
  center?: boolean;
}) {
  const settings = useContext(ConditionsContext);
  const { data } = useGame();
  const [open, show] = useState(false);
  if (!settings) return null;
  const { mode, choose, weather, failed, retry } = settings;
  const wind = mode === 'Slope + wind';
  const club = estimate && closestCarry(data.bag ?? golfer.clubs, estimate.adjusted);
  const label = estimate ? 'Plays like ≈' + estimate.adjusted + ' yd' : 'Plays like';
  const value = mode === 'Off' ? 'Slope & wind' : estimate ? lengthChange(estimate) : 'Unavailable';
  const fallback =
    wind && !weather
      ? failed
        ? 'Slope only · Wind unavailable'
        : 'Slope only · Checking wind…'
      : null;
  const detail =
    fallback ??
    (estimate
      ? [
          slopeLabel(estimate.riseFeet, true),
          estimate.headwind !== undefined && weather
            ? windEffect(estimate.headwind, weather.mph)
            : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : null);
  const close = () => show(false);
  return (
    <>
      <Tap
        style={[styles.between, { gap: space.xs, paddingVertical: space.xs }]}
        onPress={() => show(true)}
        accessibilityLabel="Plays like"
        accessibilityValue={{ text: [label, value, detail].filter(Boolean).join(', ') }}
      >
        <View style={{ flex: 1 }}>
          <Txt variant="strong" color={estimate ? c.lightGold : c.pearl}>
            {label}
          </Txt>
          {detail && (
            <Txt variant="caption" color={c.secondary} style={{ fontSize: 12 }}>
              {detail}
            </Txt>
          )}
        </View>
        <Txt variant="caption" color={c.secondary} style={{ flexShrink: 1 }}>
          {value}
        </Txt>
        <ChevronRight size={15} color={c.secondary} />
      </Tap>
      {open && (
        <Sheet title="Plays like" close={close} footer={<Button label="Done" onPress={close} />}>
          <Txt variant="caption" color={c.lightGold}>
            For practice and casual play. Leave off when playing under the Rules of Golf.
          </Txt>
          <Options
            options={['Off', 'Slope', 'Slope + wind'] as const}
            selected={mode}
            onSelect={choose}
          />
          {estimate ? (
            <>
              <View style={{ gap: space.xs }}>
                <Txt variant="caption" color={c.secondary}>
                  {estimate.yards} yd to {center ? 'green center' : 'target'} ·{' '}
                  {lengthChange(estimate)}
                </Txt>
                <Txt variant="number" color={c.lightGold} accessibilityLiveRegion="polite">
                  Play ≈{estimate.adjusted} yd
                </Txt>
                {club && (
                  <Txt variant="strong">
                    Closest {data.bag ? 'carry' : 'demo carry'} · {club.name} · {club.yards} yd
                  </Txt>
                )}
              </View>
              <View style={styles.line} />
              <View style={[styles.between, { flexWrap: 'wrap' }]}>
                <Txt>{slopeLabel(estimate.riseFeet)}</Txt>
                <Txt variant="strong">{signed(estimate.slopeYards)}</Txt>
              </View>
              {estimate.headwind !== undefined && weather && (
                <View style={[styles.between, { flexWrap: 'wrap' }]}>
                  <Txt>{windEffect(estimate.headwind, weather.mph)}</Txt>
                  <Txt variant="strong">{signed(estimate.windYards)}</Txt>
                </View>
              )}
            </>
          ) : (
            mode !== 'Off' && (
              <Txt>Choose a target within the mapped course to see an estimate.</Txt>
            )
          )}
          {wind &&
            (weather ? (
              <View style={{ gap: space.xs }}>
                <Txt variant="strong">
                  {weather.fahrenheit}°F · {weather.sky}
                </Txt>
                <Txt>
                  Wind from {weather.direction} at {weather.mph} mph
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  National Weather Service · Hourly forecast for{' '}
                  {new Date(weather.start).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}{' '}
                  (device time). Wind at your ball may differ.
                </Txt>
              </View>
            ) : failed ? (
              <>
                <Txt accessibilityRole="alert">
                  Wind unavailable. Only the slope adjustment is included.
                </Txt>
                <Button label="Retry forecast" secondary onPress={retry} />
              </>
            ) : (
              <Txt accessibilityLiveRegion="polite">Checking the course forecast…</Txt>
            ))}
          {!wind && (
            <Txt variant="caption" color={c.secondary}>
              Slope uses mapped elevation. For wind, we send the course center to the National
              Weather Service. Your GPS position stays on this device.
            </Txt>
          )}
          <Txt variant="caption" color={c.secondary}>
            We estimate 1 yd per 3 ft of elevation change, plus 1% per mph into the wind or minus
            0.5% downwind. Crosswind drift, temperature and spin aren’t included.
          </Txt>
        </Sheet>
      )}
    </>
  );
}
