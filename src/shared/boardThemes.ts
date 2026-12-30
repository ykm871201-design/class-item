export const SCENES = {
  sky: { label: '스카이 블루', bg: '#e7f2ff', color: '#162f61' },
  forest: { label: '숲속 교실', bg: '#fff2cc', color: '#173f2d' },
  night: { label: '오로라 나이트', bg: '#081333', color: '#ffffff' },
  chick: { label: '삐약 문구점', bg: '#fff2b6', color: '#383054' },
} as const;

export type Scene = keyof typeof SCENES;
export type BoardTheme = Scene | 'plain';

export function isBoardTheme(key: unknown): key is BoardTheme {
  return typeof key === 'string' && (key === 'plain' || Object.hasOwn(SCENES, key));
}
