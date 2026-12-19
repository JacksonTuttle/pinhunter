import { eagle, goodman, type Land } from './land';
export const aerial = (land: Land): number =>
  land === goodman
    ? require('../../../assets/course/johnny-goodman.jpg')
    : land === eagle
      ? require('../../../assets/course/eagle-hills.jpg')
      : require('../../../assets/course/tara-hills.jpg');
