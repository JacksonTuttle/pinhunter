export const polos = [
  { name: 'Champagne', color: '#E9D3A5', shade: '#BA9662' },
  { name: 'Ocean', color: '#6AC1FF', shade: '#2773AC' },
  { name: 'Jade', color: '#55DEAE', shade: '#168263' },
  { name: 'Coral', color: '#FF917C', shade: '#B33B38' },
  { name: 'Pearl', color: '#F5F4EB', shade: '#A2B6C5' },
] as const;
export const tones = ['#FFD9AD', '#E8AD76', '#C3875E', '#985835', '#6B3F2C', '#492E22'];
export interface Appearance {
  polo: number;
  tone: number;
}
export const defaultLook: Appearance = { polo: 0, tone: 1 };
export function validLook(value: Appearance) {
  return (
    !!value &&
    Number.isInteger(value.polo) &&
    !!polos[value.polo] &&
    Number.isInteger(value.tone) &&
    !!tones[value.tone]
  );
}
