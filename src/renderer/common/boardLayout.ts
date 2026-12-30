import { SCENES, type ArtTransparency, type BoardTheme } from '../../shared/boardThemes';

// 글자와 바탕색은 그대로 두고 그림 레이어에만 적용한다.
export function boardArtStyle({ theme, artTransparency }: { theme?: BoardTheme; artTransparency?: ArtTransparency }) {
  if (!theme || theme === 'plain') return {};
  const transparency = artTransparency?.[theme] ?? SCENES[theme].transparency;
  return { '--fade': (100 - transparency) / 100 };
}

// 삽화가 있는 가장자리를 제외하고 같은 영역에서 글자 크기와 배치를 계산한다.
export function boardLayout(theme: BoardTheme | undefined, w: number, h: number) {
  const pad = Math.min(w, h) * 0.06;
  const [top, right, bottom, left] =
    theme === 'chick' ? [0.14 * h, 0.4 * w, 0.22 * h, 0.115 * w] :
    theme === 'sky' ? [0.09 * h, 0.28 * w, 0.2 * h, 0.11 * w] :
    theme === 'forest' ? [0.11 * h, 0.17 * w, 0.28 * h, 0.17 * w] :
    theme === 'night' ? [0.11 * h, 0.16 * w, 0.26 * h, 0.12 * w] :
    theme === 'winter' ? [0.14 * h, 0.14 * w, 0.1 * h, 0.14 * w] :
    [pad, pad, pad, pad];
  const inset = [top, right, bottom, left].map(Math.round);
  return {
    padding: inset.map(n => n + 'px').join(' '),
    innerW: Math.max(0, w - inset[1] - inset[3]),
    innerH: Math.max(0, h - inset[0] - inset[2]),
  };
}
