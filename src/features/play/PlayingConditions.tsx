import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { courseWeather, type CourseBounds, type CourseForecast } from '@/services/courseWeather';
import { ClubInsight } from './ClubInsight';

import { useGame } from '@/services/GameProvider';
import { Button, Options, Tap, Txt, styles } from '@/ui/components';
import { ChevronRight } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c, space } from '@/ui/theme';
import type { Ground, Land } from '../terrain/land';
import { closestCarry } from './bag';
import {
  adjustmentModes,
  defaultAdjustment,
  lengthChange,
  playingDistance,
  windEffect,
  slopeLabel,
  type AdjustmentMode,
  type PlayingDistance,
} from './playsLike';

interface Conditions {
  mode: AdjustmentMode;
  weather?: CourseForecast;
  failed: boolean;
  retry: () => void;
}

const ConditionsContext = createContext<Conditions | null>(null);

export function useCourseWind() {
  return useContext(ConditionsContext)?.weather;
}

// Only the mode is saved. Forecast requests never receive player coordinates.
export function ConditionsProvider({
  area,
  children,
}: {
  area?: CourseBounds;
  children: ReactNode;
}) {
  const focused = useIsFocused();
  const { data } = useGame();
  const mode = data.active?.tournament ? 'Off' : (data.adjustmentMode ?? defaultAdjustment);
  const [attempt, refresh] = useState(0);
  const [forecast, setForecast] = useState<CourseForecast | 'failed'>();
  useEffect(() => {
    if (mode !== 'Slope + wind' || !focused || !area) return;
    const bounds = area;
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
      courseWeather(bounds, controller.signal)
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
      value={
        area && !data.active?.tournament
          ? {
              mode,
              weather: mode === 'Slope + wind' && forecast !== 'failed' ? forecast : undefined,
              failed: forecast === 'failed',
              retry: () => refresh((n) => n + 1),
            }
          : null
      }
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

export function PlaysLikePreference() {
  const { data } = useGame();
  const [open, show] = useState(false);
  return (
    <>
      <Tap style={styles.between} onPress={() => show(true)}>
        <Txt variant="strong">Plays like</Txt>
        <View style={styles.row}>
          <Txt color={c.lightGold}>{data.adjustmentMode ?? defaultAdjustment}</Txt>
          <ChevronRight size={16} color={c.gold} />
        </View>
      </Tap>
      {open && <ConditionsSheet close={() => show(false)} />}
    </>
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
  const [open, show] = useState(false);
  if (!settings) return null;
  const { mode, weather, failed } = settings;
  const wind = mode === 'Slope + wind';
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
      {open && <ConditionsSheet estimate={estimate} center={center} close={close} />}
    </>
  );
}

export function ConditionsSheet({
  close,
  estimate,
  center,
}: {
  close: () => void;
  estimate?: PlayingDistance | null;
  center?: boolean;
}) {
  const settings = useContext(ConditionsContext);
  const { data, update, anonymous } = useGame();
  const mode = data.active?.tournament ? 'Off' : (data.adjustmentMode ?? defaultAdjustment);
  const weather = settings?.weather;
  const club = estimate && closestCarry(data.bag ?? [], estimate.adjusted);
  const fromMap = !!settings && estimate === undefined;
  return (
    <Sheet
      title={fromMap ? 'Wind forecast' : 'Plays like'}
      close={close}
      footer={<Button label="Done" onPress={close} />}
    >
      <Txt variant="caption" color={c.lightGold}>
        {anonymous
          ? 'Distance adjustments apply during this scouting session.'
          : 'For casual play. Tournament mode turns off adjustments and club suggestions.'}
      </Txt>
      <Options
        options={adjustmentModes}
        selected={mode}
        onSelect={(next) => update((saved) => ({ ...saved, adjustmentMode: next }))}
      />
      {estimate ? (
        <>
          <View style={{ gap: space.xs }}>
            <Txt variant="caption" color={c.secondary}>
              {estimate.yards} yd to {center ? 'green center' : 'target'} · {lengthChange(estimate)}
            </Txt>
            <Txt variant="number" color={c.lightGold} accessibilityLiveRegion="polite">
              Play ≈{estimate.adjusted} yd
            </Txt>
            {club && (
              <Txt variant="strong">
                Closest carry · {club.name} · {club.yards} yd
              </Txt>
            )}
          </View>
          {!anonymous && <ClubInsight yards={estimate.adjusted} />}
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
        estimate === null &&
        mode !== 'Off' && <Txt>Choose a target within the mapped course to see an estimate.</Txt>
      )}
      {mode === 'Slope + wind' &&
        settings &&
        (weather ? (
          <View style={{ gap: space.xs }}>
            <Txt variant="strong">
              {weather.fahrenheit}°F · {weather.sky}
            </Txt>
            <Txt>
              {weather.mph
                ? 'Wind from ' + weather.direction + ' at ' + weather.mph + ' mph'
                : 'Calm · 0 mph'}
            </Txt>
            {fromMap && weather.mph > 0 && (
              <Txt>The arrow points downwind. Plays like uses only the wind along your shot.</Txt>
            )}
            <Txt variant="caption" color={c.secondary}>
              National Weather Service · Hourly forecast for{' '}
              {new Date(weather.start).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              })}{' '}
              (device time). Wind at your ball may differ.
            </Txt>
          </View>
        ) : settings.failed ? (
          <>
            <Txt accessibilityRole="alert">
              Wind unavailable. Only the slope adjustment is included.
            </Txt>
            <Button label="Retry forecast" secondary onPress={settings.retry} />
          </>
        ) : (
          <Txt accessibilityLiveRegion="polite">Checking the course forecast…</Txt>
        ))}
      <Txt variant="caption" color={c.secondary}>
        Slope uses mapped elevation. For wind, we send the course center to the National Weather
        Service. Your GPS position stays on this device.
      </Txt>
      {!fromMap && (
        <Txt variant="caption" color={c.secondary}>
          We estimate 1 yd per 3 ft of elevation change, plus 1% per mph into the wind or minus 0.5%
          downwind. Crosswind drift, temperature and spin aren’t included.
        </Txt>
      )}
    </Sheet>
  );
}
