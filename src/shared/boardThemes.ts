export const SCENES = {
  sky: { label: '스카이 블루', bg: '#f3f8ff', color: '#162f61', transparency: 80 },
  forest: { label: '숲속 교실', bg: '#fffaec', color: '#173f2d', transparency: 85 },
  night: { label: '오로라 나이트', bg: '#1f2b4b', color: '#ffffff', transparency: 75 },
  chick: { label: '삐약 문구점', bg: '#fffbea', color: '#383054', transparency: 85 },
  winter: { label: '겨울 · 크리스마스', bg: '#f5fafc', color: '#193949', transparency: 60 },
} as const;

export type Scene = keyof typeof SCENES;
export type BoardTheme = Scene | 'plain';
export type ArtTransparency = Partial<Record<Scene, number>>;

export function normalizeArtTransparency(raw: unknown): ArtTransparency {
  const result: ArtTransparency = {};
  if (!raw || typeof raw !== 'object') return result;
  for (const scene of Object.keys(SCENES) as Scene[]) {
    const value = (raw as Record<string, unknown>)[scene];
    if (typeof value === 'number' && Number.isFinite(value)) {
      const percent = Math.min(100, Math.max(0, Math.round(value)));
      if (percent !== SCENES[scene].transparency) result[scene] = percent;
    }
  }
  return result;
}

export function isBoardTheme(key: unknown): key is BoardTheme {
  return typeof key === 'string' && (key === 'plain' || Object.hasOwn(SCENES, key));
}
