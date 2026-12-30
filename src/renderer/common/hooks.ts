import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { fontStack, type UiFont } from '../../shared/fonts';

export function useSize<T extends HTMLElement>(): [React.RefObject<T | null>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 확대·축소(transform) 영향을 받지 않는 실제 배치 크기를 쓴다 (축소 미리보기에서도 실제 화면과 같은 계산)
    const update = () => {
      const r = { width: el.offsetWidth, height: el.offsetHeight };
      setSize((s) => (Math.abs(s.w - r.width) < 0.5 && Math.abs(s.h - r.height) < 0.5 ? s : { w: r.width, h: r.height }));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

/** 주기적으로 현재 시각 (남은 시간 계산은 종료 시각 기준이라 갱신 주기와 무관) */
export function useNow(intervalMs = 100, active = true): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, active]);
  return now;
}

export function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    (document as any).fonts?.ready?.then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

// 글꼴 파일을 다 읽거나 글꼴을 바꾸면 글자 너비가 달라지므로, 그때마다 글자 크기를 다시 계산한다
let fontVersion = 0;
const fontListeners = new Set<() => void>();
const fontChanged = () => {
  fontVersion++;
  fontListeners.forEach((l) => l());
};
document.fonts.addEventListener('loadingdone', fontChanged);

/** 글자 크기를 재는 useMemo의 의존성에 넣는다 */
export function useFontVersion(): number {
  return useSyncExternalStore(
    (l) => {
      fontListeners.add(l);
      return () => void fontListeners.delete(l);
    },
    () => fontVersion,
  );
}

/** 이 창 전체의 글꼴 */
export function useUiFont(id: UiFont | undefined): void {
  useLayoutEffect(() => {
    if (!id) return;
    document.documentElement.style.setProperty('--font', fontStack(id));
    document.documentElement.dataset.uiFont = id;
    fontChanged();
  }, [id]);
}
