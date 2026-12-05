import { Match } from './app.js?v=20261205-discipline-weight';
export const normalizeBoutLayout = value => value === 'diagonal' ? 'diagonal' : 'level';
export function createBout(styles = ['Boxing', 'Taekwondo'], layout = 'level', seed = 12) {
  const match = new Match(seed, 2, { styles, personalities: ['Aggressive', 'Aggressive'], names: styles.map(style => style.toUpperCase()) });
  const diagonal = normalizeBoutLayout(layout) === 'diagonal';
  match.fighters.forEach((f, i) => { f.x = diagonal ? 550 + i * 60 : 540 + i * 120; f.y = diagonal ? 355 + i * 70 : 400; f.facing = i ? -1 : 1; });
  return match;
}
