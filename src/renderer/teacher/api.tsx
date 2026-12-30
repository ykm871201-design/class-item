import { createContext, useContext, useEffect, useState } from 'react';
import type { FullState } from '../../shared/types';

export interface Api {
  getState(): Promise<FullState>;
  dispatch(a: { type: string; [k: string]: any }): Promise<{ ok: boolean; error?: string; [k: string]: any }>;
  app(a: { type: string; [k: string]: any }): Promise<{ ok: boolean; error?: string; [k: string]: any }>;
  confirm(o: { message: string; detail?: string; ok?: string; cancel?: string }): Promise<boolean>;
  onState(cb: (s: FullState) => void): () => void;
  onSound(cb: (p: { runId: string; sound: string; volume: number; at?: number }) => void): () => void;
  onNav(cb: (tab: string) => void): () => void;
}

declare global {
  interface Window {
    api: Api;
    __soundPlays?: string[];
  }
}

export const api = (): Api => window.api;

// ---- 알림 메시지 (토스트) ----
export type ToastKind = 'info' | 'ok' | 'warn' | 'err';
type Toast = { id: number; kind: ToastKind; text: string };
let toasts: Toast[] = [];
const listeners = new Set<(t: Toast[]) => void>();
let seq = 1;
export function toast(text: string, kind: ToastKind = 'info', ms = 4500) {
  const t = { id: seq++, kind, text };
  toasts = [...toasts.filter(x => x.kind !== 'ok').slice(-2), t];
  listeners.forEach((l) => l(toasts));
  setTimeout(() => dismissToast(t.id), kind === 'err' ? Math.max(ms, 7000) : ms);
}
export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  listeners.forEach((l) => l(toasts));
}
export function useToasts(): Toast[] {
  const [t, setT] = useState(toasts);
  useEffect(() => {
    listeners.add(setT);
    return () => {
      listeners.delete(setT);
    };
  }, []);
  return t;
}

/** 동작 실행 — 실패하면 안내 메시지 표시 */
export async function act(type: string, payload: Record<string, any> = {}, okText?: string) {
  const r = await api().dispatch({ type, ...payload });
  if (!r.ok && r.error) toast(r.error, 'err');
  else if (r.output === 'unavailable') toast('학생 창을 표시하지 못했습니다. 디스플레이를 연결하거나 미리보기 창을 열어 주세요.', 'warn');
  else if (r.output === 'preview') toast('미리보기 창에만 표시했습니다.', 'info');
  else if (r.output === 'covered') toast('타이머를 닫으면 선택한 화면이 보입니다.', 'info');
  else if (r.ok && okText) toast(okText, 'ok', 2500);
  return r;
}

export const StateCtx = createContext<FullState | null>(null);
export function useAppState(): FullState {
  const s = useContext(StateCtx);
  if (!s) throw new Error('no state');
  return s;
}
