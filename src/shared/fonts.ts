// 앱에 함께 들어 있는 글꼴 목록. 파일은 assets/fonts, @font-face는 src/renderer/fonts.css
import type { BoardTheme } from './boardThemes';

const FALLBACK = "'CT Pretendard', 'Malgun Gothic', '맑은 고딕', 'Apple SD Gothic Neo', 'Noto Sans CJK KR', 'Noto Sans KR', sans-serif";

const STACK = {
  pretendard: FALLBACK,
  'nanum-round': `'CT NanumSquareRound', ${FALLBACK}`,
  'gowun-dodum': `'CT Gowun Dodum', ${FALLBACK}`,
  'gowun-batang': `'CT Gowun Batang', ${FALLBACK}`,
  jua: `'CT Jua', ${FALLBACK}`,
  'do-hyeon': `'CT Do Hyeon', ${FALLBACK}`,
  gaegu: `'CT Gaegu', ${FALLBACK}`,
  system: "'Malgun Gothic', '맑은 고딕', 'Apple SD Gothic Neo', 'Noto Sans CJK KR', 'Noto Sans KR', sans-serif",
} as const;

export type FontId = keyof typeof STACK;
export const fontStack = (id: FontId): string => STACK[id];

/** 화면 전체 글꼴: 작은 글씨도 읽기 쉽고, 숫자 폭이 일정해 시계·타이머가 흔들리지 않는 것만 */
export const UI_FONTS = [
  { id: 'pretendard', name: '프리텐다드', note: '깔끔하고 또렷함 · 기본' },
  { id: 'nanum-round', name: '나눔스퀘어라운드', note: '모서리가 둥글어 부드러움' },
  { id: 'gowun-dodum', name: '고운돋움', note: '손으로 쓴 듯 따뜻함' },
  { id: 'system', name: '맑은 고딕', note: '윈도우 기본 글꼴' },
] as const satisfies readonly { id: FontId; name: string; note: string }[];
export type UiFont = (typeof UI_FONTS)[number]['id'];
export const DEFAULT_UI_FONT: UiFont = 'pretendard';
export const isUiFont = (v: unknown): v is UiFont => UI_FONTS.some((f) => f.id === v);

/** 칠판 글꼴: 큰 글씨로 멀리서 읽히는 것. 'theme'은 테마마다 어울리는 글꼴 */
export const BOARD_FONTS = [
  { id: 'theme', name: '테마에 맞춤' },
  { id: 'pretendard', name: '프리텐다드' },
  { id: 'nanum-round', name: '나눔스퀘어라운드' },
  { id: 'gowun-dodum', name: '고운돋움' },
  { id: 'gowun-batang', name: '고운바탕' },
  { id: 'jua', name: '주아' },
  { id: 'do-hyeon', name: '도현' },
  { id: 'gaegu', name: '개구' },
] as const satisfies readonly { id: FontId | 'theme'; name: string }[];
export type BoardFont = (typeof BOARD_FONTS)[number]['id'];
export const isBoardFont = (v: unknown): v is BoardFont => BOARD_FONTS.some((f) => f.id === v);

const THEME_FONT: Partial<Record<BoardTheme, FontId>> = { sky: 'nanum-round', forest: 'gowun-batang', night: 'pretendard', chick: 'jua', winter: 'gowun-dodum' };

/** 칠판 글자에 쓸 font-family. 단색 배경 + '테마에 맞춤'이면 undefined (화면 글꼴을 따름) */
export function boardFontStack(theme: BoardTheme | undefined, font: BoardFont | undefined): string | undefined {
  const id = font && font !== 'theme' ? font : THEME_FONT[theme ?? 'plain'];
  return id && STACK[id];
}
