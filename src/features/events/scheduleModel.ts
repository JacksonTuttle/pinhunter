import { events } from '../../data/mock.ts';

export const formats = [
  '2v2 scramble',
  'Individual stroke play',
  '2v2 best ball',
  '2v2v2v2 scramble',
] as const;
export interface Competition {
  id: string;
  name: string;
  format: string;
  date: string;
  holes: number;
  details: string;
  code: string;
}

export function isLocalEvent(event: Competition) {
  return event.id.startsWith('local-');
}

export const fixtures: Competition[] = events.map((e, i) => ({
  ...e,
  code: ['EAGLE', 'NINE', 'PAIRS'][i]!,
}));
export const exhibition: Competition = {
  id: 'four',
  name: 'Eagle Hills Invitational',
  format: formats[3],
  holes: 18,
  details:
    'Four pairs play a scramble. Each pair chooses its best shot and plays together from there.',
  date: '2026-12-19T09:00:00',
  code: 'FOUR',
};
export const past: Competition = {
  ...exhibition,
  id: 'autumn',
  name: 'Autumn Classic',
  date: '2026-10-24T09:00:00',
  code: 'FALL',
};
export const teams = [
  { name: 'Pines', initials: 'PI', color: '#176B50', active: -5, final: -8 },
  { name: 'Falcons', initials: 'FA', color: '#2B5479', active: -3, final: -6 },
  { name: 'Embers', initials: 'EM', color: '#924C36', active: -2, final: -4 },
  { name: 'Royals', initials: 'RO', color: '#615383', active: 0, final: -1 },
];

export function validEvent(e: Competition) {
  return (
    e &&
    [e.id, e.name, e.code, e.format, e.details, e.date].every(
      (v) => typeof v === 'string' && v.trim().length > 0,
    ) &&
    Number.isFinite(Date.parse(e.date)) &&
    (e.holes === 9 || e.holes === 18)
  );
}

export function calendarDay(now: Date) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export function eventDate(input: string, now = new Date()) {
  const date = new Date(input + 'T09:00:00');
  return calendarDay(date) === input && input >= calendarDay(now) && Number.isFinite(date.getTime())
    ? input + 'T09:00:00'
    : null;
}
export function schedule(local: Competition[], today = calendarDay(new Date())) {
  const all = [...local, ...fixtures].sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = all.filter((e) => e.date.slice(0, 10) >= today);
  const completed = [past, ...all.filter((e) => e.date.slice(0, 10) < today)].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  return { upcoming, active: [exhibition], completed, all: [...all, past, exhibition] };
}
