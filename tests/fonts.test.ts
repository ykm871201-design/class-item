import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BOARD_FONTS, boardFontStack, fontStack, UI_FONTS } from '../src/shared/fonts';
import { defaultData, normalizeData } from '../src/shared/defaults';
import { buildStudentView } from '../src/shared/studentView';
import { Controller, type Ports } from '../src/main/controller';

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'src/renderer/fonts.css'), 'utf8');

describe('글꼴', () => {
  it('고를 수 있는 글꼴은 모두 @font-face와 파일이 있음', () => {
    const files = [...css.matchAll(/url\('\.\.\/\.\.\/(assets\/fonts\/[^']+)'\)/g)].map((m) => m[1]);
    expect(files.length).toBeGreaterThan(8);
    for (const f of files) expect(fs.statSync(path.join(root, f)).size).toBeGreaterThan(50_000);
    const ids = [...UI_FONTS, ...BOARD_FONTS].map((f) => f.id).filter((id) => id !== 'theme' && id !== 'system');
    for (const id of ids) {
      const family = /'(CT [^']+)'/.exec(fontStack(id))![1];
      expect(css).toContain(`font-family: '${family}'`);
    }
  });

  it('나눔스퀘어라운드에서 빈칸으로 나오는 글자(뒴)는 빼고, 있는 글자(가)는 씀', () => {
    const face = css.split('@font-face').find((x) => x.includes('NanumSquareRoundEB'))!;
    const ranges = /unicode-range: ([^;]+);/.exec(face)![1].split(',').map((r) => r.slice(2).split('-').map((h) => parseInt(h, 16)));
    const has = (ch: string) => ranges.some(([a, z = a]) => ch.codePointAt(0)! >= a && ch.codePointAt(0)! <= z);
    expect([has('뒴'), has('가'), has('쪽'), has('3')]).toEqual([false, true, true, true]);
  });

  it('칠판 글꼴: 테마에 맞춤이면 테마마다, 직접 고르면 그 글꼴, 단색 배경은 화면 글꼴', () => {
    expect(boardFontStack('forest', 'theme')).toContain('Gowun Batang');
    expect(boardFontStack('winter', 'theme')).toContain('Gowun Dodum');
    expect(boardFontStack('chick', undefined)).toContain('Jua');
    expect(boardFontStack('chick', 'do-hyeon')).toContain('Do Hyeon');
    expect(boardFontStack('plain', 'theme')).toBeUndefined();
  });

  it('예전 저장 파일·잘못된 값은 기본 글꼴, 고른 값은 저장 후에도 유지되고 학생 화면에 전달', () => {
    const raw: any = JSON.parse(JSON.stringify(defaultData()));
    delete raw.settings.uiFont;
    delete raw.boardDraft.font;
    raw.boardPublished.font = 'constructor';
    const old = normalizeData(raw);
    expect([old.settings.uiFont, old.boardDraft.font, old.boardPublished.font]).toEqual(['pretendard', 'theme', 'theme']);
    raw.settings.uiFont = 'nanum-round';
    raw.boardPublished.font = 'jua';
    const kept = normalizeData(raw);
    const view = buildStudentView(kept, { timer: { shown: false } as any, seatingReveal: null, pickerReveal: null });
    expect([view.uiFont, view.board.font]).toEqual(['nanum-round', 'jua']);
  });

  it('컨트롤러: 화면 글꼴은 바로, 칠판 글꼴은 공개해야 학생 화면에 반영 · 없는 글꼴은 무시', () => {
    const ports = { persist() {}, persistNow() {}, showStudent: () => true, hideStudent() {}, applyTopmost() {}, playSound() {}, notify() {}, broadcast() {}, studentWindowStatus: () => ({}), displays: () => [] } as unknown as Ports;
    const ctl = new Controller(defaultData(), ports, { userDataPath: '', appVersion: 't' });
    ctl.dispatch({ type: 'settings/update', patch: { uiFont: 'gowun-dodum' } });
    ctl.dispatch({ type: 'settings/update', patch: { uiFont: 'nope' } });
    expect(ctl.studentView().uiFont).toBe('gowun-dodum');
    expect(ctl.elections.voteView(false).uiFont).toBe('gowun-dodum');
    ctl.dispatch({ type: 'board/updateDraft', patch: { font: 'gaegu' } });
    ctl.dispatch({ type: 'board/updateDraft', patch: { font: 'nope' } });
    expect(ctl.studentView().board.font).toBe('theme');
    ctl.dispatch({ type: 'board/publish' });
    expect(ctl.studentView().board).toMatchObject({ font: 'gaegu', theme: 'sky' }); // 글꼴만 바꿔도 테마는 그대로
  });
});
