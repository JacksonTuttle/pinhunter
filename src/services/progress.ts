import { validFlags, validNote, type CourseNote } from '../features/play/courseMarks.ts';
import { ratingSets, type RatingSet } from '../features/stats/teeRatings.ts';
import { validBag, type Club } from '../features/play/bag.ts';
import { validProfile, type GolferProfile } from '../features/profile/profile.ts';
import { validMiss, validReview } from '../features/play/accuracy.ts';
import { maxBeyondCenter } from '../features/play/geometry.ts';
import { validGpsSequence } from '../features/play/gpsShots.ts';
import { validCounts } from '../features/play/shortGame.ts';
import { holesFor, isCard, nines, type Hole } from '../features/play/yardages.ts';
import { adjustmentModes, type AdjustmentMode } from '../features/play/playsLike.ts';
import { validLook, type Appearance } from '../features/terrain/appearance.ts';
import { validEvent, type Competition } from '../features/events/scheduleModel.ts';
import {
  courseIndex,
  finish,
  type InProgress,
  type Round,
  type Score,
  maxStrokes,
} from '../features/play/golf.ts';

export interface Progress {
  courseNotes?: CourseNote[];
  profile?: GolferProfile;
  bag?: Club[];
  appearance?: Appearance;
  adjustmentMode?: AdjustmentMode;
  batterySaver?: boolean;
  welcomed?: boolean;
  ratingSet?: RatingSet;
  localEvents?: Competition[];
  templates?: string[];
  practiceLog?: { date: string; minutes: number; drill: string }[];
  active: InProgress | null;
  rounds: Round[];
  attending: string[];
  steps: string[];
  seenEvents: boolean;
}

export const initialProgress: Progress = {
  active: null,
  rounds: [],
  attending: [],
  steps: [],
  seenEvents: false,
};

export function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function validScore(score: Score, { yards, par }: Hole, mapped: boolean) {
  return (
    score &&
    Number.isInteger(score.strokes) &&
    score.strokes >= 1 &&
    score.strokes <= maxStrokes &&
    Number.isInteger(score.putts) &&
    score.putts >= 0 &&
    score.putts <= score.strokes &&
    validCounts(score) &&
    (score.fairway === undefined || typeof score.fairway === 'boolean') &&
    (score.gir === undefined || typeof score.gir === 'boolean') &&
    validMiss(score.gir, score.girMiss) &&
    validMiss(score.fairway, score.fairwayMiss) &&
    validReview(score, 'gir', par) &&
    validReview(score, 'fairway', par) &&
    (par !== 3 || score.fairwayMiss === undefined) &&
    (score.gpsShots === undefined ||
      (mapped &&
        Array.isArray(score.gpsShots) &&
        score.gpsShots.length <= maxStrokes &&
        validGpsSequence(score.gpsShots))) &&
    (score.shots === undefined ||
      (Array.isArray(score.shots) &&
        score.shots.every(
          (shot) =>
            shot &&
            typeof shot.club === 'string' &&
            shot.landing &&
            Number.isFinite(shot.landing.x) &&
            Math.abs(shot.landing.x) <= 60 &&
            Number.isFinite(shot.landing.y) &&
            shot.landing.y >= 0 &&
            shot.landing.y <= yards &&
            (shot.beyondCenter === undefined ||
              (mapped &&
                shot.landing.y === yards &&
                Number.isFinite(shot.beyondCenter) &&
                shot.beyondCenter > 0 &&
                shot.beyondCenter <= maxBeyondCenter)),
        )))
  );
}

function validRound(round: Round, length: number) {
  return (
    round &&
    (length === 9 || length === 18) &&
    (round.startHole === undefined || (round.startHole === 10 && length === 9 && !!round.card)) &&
    !(round.card?.short11 && length === 9 && !round.startHole) &&
    typeof round.id === 'string' &&
    (round.practice === undefined || typeof round.practice === 'boolean') &&
    Array.isArray(round.scores) &&
    (round.tournament === undefined ||
      (round.tournament === true &&
        !!round.card &&
        !round.testMode &&
        !round.practice &&
        !round.scores?.some((s) => s.shots?.length))) &&
    (round.testMode === undefined || round.testMode === true) &&
    typeof round.date === 'string' &&
    Number.isFinite(Date.parse(round.date)) &&
    round.scores.length <= length &&
    (round.card === undefined ||
      (isCard(round.card) &&
        (round.card.backNine === undefined || length === 18) &&
        length <= holesFor(round.card).length &&
        (!round.startHole || !nines(round.card).length))) &&
    round.scores.every((score, i) =>
      validScore(score, holesFor(round.card)[courseIndex(round, i)]!, !!round.card),
    )
  );
}

function validActive(round: InProgress) {
  return (
    validRound(round, round?.length) &&
    validFlags(round.flags, round.card, courseIndex(round, 0), round.length) &&
    Number.isInteger(round.index) &&
    round.index >= 0 &&
    round.index < round.scores.length &&
    (round.scored === undefined ||
      (Array.isArray(round.scored) &&
        new Set(round.scored).size === round.scored.length &&
        round.scored.every(
          (slot) => Number.isInteger(slot) && slot >= 0 && slot < round.scores.length,
        )))
  );
}

function strings(value: unknown) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function decode(raw: string | null): Progress {
  if (raw === null) return initialProgress;
  const data: Progress = JSON.parse(raw);
  if (
    !data ||
    (data.courseNotes !== undefined &&
      (!Array.isArray(data.courseNotes) ||
        !data.courseNotes.every(validNote) ||
        new Set(data.courseNotes.map((n) => n.id)).size !== data.courseNotes.length)) ||
    (data.profile !== undefined && !validProfile(data.profile)) ||
    (data.ratingSet !== undefined && !ratingSets.includes(data.ratingSet)) ||
    (data.bag !== undefined && !validBag(data.bag)) ||
    (data.appearance !== undefined && !validLook(data.appearance)) ||
    (data.welcomed !== undefined && typeof data.welcomed !== 'boolean') ||
    (data.batterySaver !== undefined && typeof data.batterySaver !== 'boolean') ||
    (data.adjustmentMode !== undefined && !adjustmentModes.includes(data.adjustmentMode)) ||
    (data.localEvents !== undefined &&
      (!Array.isArray(data.localEvents) || !data.localEvents.every(validEvent))) ||
    (data.templates !== undefined && !strings(data.templates)) ||
    (data.practiceLog !== undefined &&
      (!Array.isArray(data.practiceLog) ||
        !data.practiceLog.every(
          (day) =>
            day &&
            typeof day.drill === 'string' &&
            typeof day.date === 'string' &&
            Number.isFinite(Date.parse(day.date)) &&
            Number.isInteger(day.minutes) &&
            day.minutes > 0,
        ))) ||
    !strings(data.attending) ||
    !strings(data.steps) ||
    typeof data.seenEvents !== 'boolean' ||
    !Array.isArray(data.rounds) ||
    !data.rounds.every((r) => validRound(r, r?.scores?.length) && !('scored' in r)) ||
    (data.active !== null && !validActive(data.active))
  ) {
    throw new Error('Invalid local progress');
  }
  return data;
}

export interface ProgressRepository {
  read(): Promise<Progress>;
  write(value: Progress): Promise<void>;
}

// Publish the finished card only after storage accepts the entire snapshot.
export async function saveCompletedRound(
  repository: ProgressRepository,
  data: Progress,
  id: string,
) {
  if (data.active?.id !== id) throw new Error('Round is no longer active');
  const next = { ...data, active: null, rounds: [finish(data.active), ...data.rounds] };
  await repository.write(next);
  return next;
}

export function createRepository(storage: {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}): ProgressRepository {
  const key = 'pinhunter:progress:v1';
  let pending = Promise.resolve();
  return {
    async read() {
      await pending;
      return decode(await storage.getItem(key));
    },
    write(value) {
      const saved = pending.then(() => storage.setItem(key, JSON.stringify(value)));
      pending = saved.catch(() => {
        /* The caller handles errors. Later saves can still run. */
      });
      return saved;
    },
  };
}
