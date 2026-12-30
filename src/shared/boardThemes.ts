export const SCENES = {
  sky: { label: '스카이 블루', bg: '#f3f8ff', color: '#162f61' },
  forest: { label: '숲속 교실', bg: '#fffaec', color: '#173f2d' },
  night: { label: '오로라 나이트', bg: '#1f2b4b', color: '#ffffff' },
  chick: { label: '삐약 문구점', bg: '#fffbea', color: '#383054' },
  winter: { label: '겨울 · 크리스마스', bg: '#f5fafc', color: '#193949' },
} as const;

export type Scene = keyof typeof SCENES;
export type BoardTheme = Scene | 'plain';

export function isBoardTheme(key: unknown): key is BoardTheme {
  return typeof key === 'string' && (key === 'plain' || Object.hasOwn(SCENES, key));
}
