import { eagle, goodman, tara, willow, benson, bay, ashland, type Land } from './land';

const photos = new Map<Land, number>([
  [eagle, require('../../../assets/course/eagle-hills.jpg')],
  [tara, require('../../../assets/course/tara-hills.jpg')],
  [goodman, require('../../../assets/course/johnny-goodman.jpg')],
  [willow, require('../../../assets/course/willow-lakes.jpg')],
  [benson, require('../../../assets/course/benson-park.jpg')],
  [bay, require('../../../assets/course/bay-hills.jpg')],
  [ashland, require('../../../assets/course/ashland.jpg')],
]);

export function aerial(land: Land): number {
  const photo = land.preview?.photo ?? photos.get(land);
  if (photo === undefined) throw new Error('Missing course aerial');
  return photo;
}
