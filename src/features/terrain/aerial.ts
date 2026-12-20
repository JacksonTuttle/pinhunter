import { eagle, goodman, type Land } from './land';
export const aerial = (land: Land): number =>
  land.preview?.photo ??
  (land === goodman
    ? require('../../../assets/course/johnny-goodman.jpg')
    : land === eagle
      ? require('../../../assets/course/eagle-hills.jpg')
      : require('../../../assets/course/tara-hills.jpg'));
