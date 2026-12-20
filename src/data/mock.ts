import { type Round } from '../features/play/golf.ts';

export const golfer = {
  name: process.env.EXPO_PUBLIC_GOLFER_NAME?.trim() || 'Jackson',
  estimatedHandicap: 8.0,
  clubs: [
    { name: 'Driver', yards: 290 },
    { name: '3-wood', yards: 260 },
    { name: '5-wood', yards: 240 },
    { name: '4-hybrid', yards: 222 },
    { name: '5-iron', yards: 208 },
    { name: '6-iron', yards: 197 },
    { name: '7-iron', yards: 185 },
    { name: '8-iron', yards: 172 },
    { name: '9-iron', yards: 158 },
    { name: 'Pitching wedge', yards: 142 },
    { name: 'Gap wedge', yards: 125 },
    { name: 'Sand wedge', yards: 110 },
    { name: 'Lob wedge', yards: 90 },
    { name: 'Putter', yards: null },
  ],
};

// Rows are ordered newest first, with one digit per hole.
function sample(date: string, strokes: string, putts: string): Round {
  return {
    id: 'sample-' + date,
    date: date + 'T12:00:00',
    scores: [...strokes].map((n, i) => ({ strokes: Number(n), putts: Number(putts[i]) })),
  };
}

export const samples: Round[] = [
  sample('2026-10-17', '454454364543554455', '222121221222212122'),
  sample('2026-10-10', '553544455454653554', '221222221222222221'),
  sample('2026-10-04', '453544354443554454', '122221222122211221'),
  sample('2026-09-27', '463454355544544554', '221212222222212222'),
  sample('2026-09-21', '454454355', '222122212'),
  sample('2026-09-18', '454545364543543465', '222212221212221222'),
  sample('2026-09-12', '553445355554654454', '222222121222321222'),
  sample('2026-09-05', '454544454553543455', '222212212221221222'),
  sample('2026-08-29', '453554354443553455', '121222122221221222'),
  sample('2026-08-22', '554454365453554464', '222212222222221222'),
  sample('2026-08-14', '463554365454653455', '222222222222221222'),
];

export const events = [
  {
    id: 'cup',
    name: 'Eagle Hills Cup',
    date: '2027-04-24T08:30:00',
    format: '2v2 scramble',
    details: 'Both partners hit from the better lie on each shot. Record one team score per hole.',
    holes: 18,
  },
  {
    id: 'twilight',
    name: 'Twilight Nine',
    date: '2027-05-06T17:15:00',
    format: 'Individual stroke play',
    details: 'Count every stroke on the front nine. Lowest gross score wins.',
    holes: 9,
  },
  {
    id: 'pairs',
    name: 'Papillion Pairs',
    date: '2027-05-22T09:00:00',
    format: '2v2 best ball',
    details: 'Play your own ball. The lower score from each pair counts on each hole.',
    holes: 18,
  },
];

export const drills = [
  {
    id: 'pace',
    name: 'Lag putting',
    minutes: 15,
    goal: 'Leave a short second putt from three distances.',
    steps: [
      'Mark a 3-foot circle around a cup with tees.',
      'Roll five balls each from 20, 30 and 40 feet. Count finishes inside the circle.',
      'Repeat the weakest distance until four of five finish inside.',
    ],
  },
  {
    id: 'wedges',
    name: 'Wedge ladder',
    minutes: 20,
    goal: 'Build consistent carries at three targets.',
    steps: [
      'Pick targets at 40, 60 and 80 yards.',
      'Hit five balls to each target, starting with the nearest.',
      'Alternate targets for nine balls. Count carries within five yards.',
    ],
  },
  {
    id: 'tee',
    name: 'Fairway finder',
    minutes: 15,
    goal: 'Find a repeatable tee shot under pressure.',
    steps: [
      'Choose two range markers as a fairway.',
      'Hit five drivers with a full pre-shot routine.',
      'Try five with a 3-wood. Compare how many stayed between the markers.',
    ],
  },
];
