export const colors = {
  navy: '#07131D',
  slate: '#0E202C',
  elevated: '#162B38',
  gold: '#D9BE89',
  lightGold: '#F0D9AA',
  pearl: '#F8F6EF',
  secondary: '#ABBBCA',
  forest: '#176B50',
  blue: '#8DBDCA',
  mint: '#94D4B6',
  stroke: '#30404E',
  overlay: 'rgba(8,19,29,0.82)',
  danger: '#FFADA4',
};
export const space = { xs: 4, sm: 8, md: 12, lg: 16, gutter: 22, xl: 24, xxl: 32 };
export const radius = { small: 7, medium: 10, large: 15, pill: 999 };
export const type = {
  hero: { fontFamily: 'Display', fontSize: 44, letterSpacing: -1.1 },
  title: { fontFamily: 'Display', fontSize: 33, letterSpacing: -0.8 },
  heading: { fontFamily: 'Display', fontSize: 22, letterSpacing: -0.4 },
  subheading: { fontFamily: 'Display', fontSize: 18, letterSpacing: -0.2 },
  number: { fontFamily: 'Medium', fontSize: 26, letterSpacing: -0.7 },
  strong: { fontFamily: 'Semi', fontSize: 15, letterSpacing: -0.2 },
  body: { fontFamily: 'Body', fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: 'Medium', fontSize: 13 },
  label: { fontFamily: 'Semi', fontSize: 10.5, letterSpacing: 2.05 },
} as const;
