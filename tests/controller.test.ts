import { describe, it, expect } from 'vitest';
import { Controller, type Ports } from '../src/main/controller';
import { defaultData, normalizeData } from '../src/shared/defaults';
import { SCENES } from '../src/shared/boardThemes';

function make() {
  const shown: string[] = [];
  const ports: Ports = {
    persist: () => {},
    persistNow: () => {},
    showStudent: () => (shown.push('show'), true),
    hideStudent: () => {},
    applyTopmost: () => {},
    playSound: () => {},
    notify: () => {},
    broadcast: () => {},
    studentWindowStatus: () => ({ visible: true, mode: 'display', fullscreen: true, displayAvailable: true, displayLabel: 'TV', alwaysOnTop: true }),
    displays: () => [],
  };
  const ctl = new Controller(defaultData(), ports, { userDataPath: '', appVersion: 'test' });
  return { ctl, shown };
}

describe('칠판 테마', () => {
  it('그림 투명도를 테마별로 저장하고 현재 테마의 공개된 값만 학생에게 보낸다', () => {
    const { ctl } = make();
    const artTransparency = { winter: 35, forest: 100, sky: 0 };
    ctl.dispatch({ type: 'board/updateDraft', patch: { theme: 'winter', artTransparency } });
    expect(ctl.studentView().board.artTransparency).toEqual({});
    const saved = normalizeData(JSON.parse(JSON.stringify(ctl.data)));
    expect(saved.boardDraft.artTransparency).toEqual(artTransparency);
    expect(saved.boardPublished.artTransparency).toEqual({});
    ctl.dispatch({ type: 'board/publish' });
    expect(ctl.studentView().board.artTransparency).toEqual({ winter: 35 });
    ctl.dispatch({ type: 'board/setLive', value: true });
    ctl.dispatch({ type: 'board/updateDraft', patch: { theme: 'sky' } });
    expect(ctl.studentView().board.artTransparency).toEqual({ sky: 0 });
    ctl.dispatch({ type: 'board/updateDraft', patch: { theme: 'forest' } });
    expect(ctl.studentView().board.artTransparency).toEqual({ forest: 100 });
    ctl.dispatch({ type: 'board/updateDraft', patch: { bg: '#ffffff' } });
    expect(ctl.studentView().board.artTransparency).toEqual({});
  });

  it('예전 칠판은 기본 투명도를 쓰고 범위 밖의 값이나 잘못된 설정을 정리한다', () => {
    const old = defaultData();
    delete old.boardDraft.artTransparency;
    expect(normalizeData(old).boardDraft.artTransparency).toEqual({});
    const artTransparency = { winter: 60, sky: -5, forest: 115, chick: 32.8, night: 'none', unknown: 1 };
    const updated = normalizeData({ ...old, boardDraft: { ...old.boardDraft, artTransparency } });
    expect(updated.boardDraft.artTransparency).toEqual({ sky: 0, forest: 100, chick: 33 });
  });

  it('겨울 칠판과 직접 고른 글꼴을 저장하고 학생 위젯 테마는 그대로 둔다', () => {
    const { ctl } = make();
    const { bg, color } = SCENES.winter;
    const board = { theme: 'winter', bg, color, text: '첫눈이 내려요', font: 'gowun-batang' };
    ctl.dispatch({ type: 'board/updateDraft', patch: board });
    ctl.dispatch({ type: 'board/publish' });
    expect(ctl.studentView().board).toMatchObject(board);
    const saved = normalizeData(ctl.data);
    expect(saved.boardDraft).toMatchObject(board);
    expect(saved.boardPublished).toMatchObject(board);
    expect(saved.widget.studentTheme).toBe('default');
  });

  it('편집본과 공개본을 따로 보관하고 실시간 반영 상태를 따른다', () => {
    const { ctl } = make();
    expect(ctl.studentView().board.theme).toBe('sky');
    ctl.dispatch({ type: 'board/updateDraft', patch: { theme: 'forest', bg: '#fff2cc', color: '#173f2d' } });
    expect(ctl.studentView().board.theme).toBe('sky');
    const saved = normalizeData(ctl.data);
    expect(saved.boardDraft.theme).toBe('forest');
    expect(saved.boardPublished.theme).toBe('sky');
    ctl.dispatch({ type: 'board/publish' });
    expect(ctl.studentView().board.theme).toBe('forest');
    ctl.dispatch({ type: 'board/setLive', value: true });
    ctl.dispatch({ type: 'board/updateDraft', patch: { theme: 'chick', bg: '#fff2b6', color: '#383054' } });
    expect(ctl.studentView().board.theme).toBe('chick');
    ctl.dispatch({ type: 'board/updateDraft', patch: { theme: 'constructor' } });
    expect(ctl.studentView().board.theme).toBe('chick');
    ctl.dispatch({ type: 'board/updateDraft', patch: { bg: '#211144' } });
    expect(ctl.studentView().board).toMatchObject({ theme: 'plain', bg: '#211144' });
  });

  it('구버전 칠판의 문구와 색을 보존하고 미등록 테마는 단색으로 처리한다', () => {
    const legacy = { text: '수업 준비', bg: '#121521', color: '#fffaaa' };
    const upgraded = normalizeData({ ...defaultData(), boardDraft: legacy, boardPublished: { ...legacy, theme: 'unknown' } });
    expect(upgraded.boardDraft).toMatchObject({ ...legacy, theme: 'plain' });
    expect(upgraded.boardPublished).toMatchObject({ ...legacy, theme: 'plain' });
    // 그림 테마는 저장된 예전 바탕색 대신 지금 테마의 바탕색을 쓰고, 고른 글자색은 유지한다
    const scene = normalizeData({ ...defaultData(), boardDraft: { ...legacy, theme: 'chick', bg: '#fff2b6', color: '#bb2543' } });
    expect(scene.boardDraft).toMatchObject({ theme: 'chick', bg: SCENES.chick.bg, color: '#bb2543' });
    expect(normalizeData(upgraded).boardDraft).toEqual(upgraded.boardDraft);
  });
});

describe('칠판 실시간 반영', () => {
  it('꺼져 있으면 입력해도 학생 화면(공개본)은 그대로', () => {
    const { ctl } = make();
    ctl.dispatch({ type: 'board/updateDraft', patch: { text: '작성 중' } });
    expect(ctl.studentView().board.text).toBe('');
  });
  it('켜면 지금 내용을 바로 표시하고, 이후 입력·스타일 변경·지우기가 즉시 반영', () => {
    const { ctl, shown } = make();
    ctl.dispatch({ type: 'board/updateDraft', patch: { text: '첫 문장' } });
    ctl.dispatch({ type: 'board/setLive', value: true });
    expect(ctl.studentView().base).toBe('board');
    expect(ctl.studentView().board.text).toBe('첫 문장');
    expect(shown.length).toBe(1);
    ctl.dispatch({ type: 'board/updateDraft', patch: { text: '바로 보이는 문장' } });
    expect(ctl.studentView().board.text).toBe('바로 보이는 문장');
    ctl.dispatch({ type: 'board/updateDraft', patch: { color: '#ffffff', bg: '#1f4d3a' } });
    expect(ctl.studentView().board.bg).toBe('#1f4d3a');
    ctl.dispatch({ type: 'board/clearDraft' });
    expect(ctl.studentView().board.text).toBe('');
    expect(ctl.data.settings.boardLive).toBe(true);
  });
  it('실시간 반영 중 자리 배치 등을 보고 있으면 화면을 칠판으로 빼앗지 않고 문구만 갱신', () => {
    const { ctl } = make();
    ctl.dispatch({ type: 'board/setLive', value: true });
    ctl.data.studentBase = 'blank';
    ctl.dispatch({ type: 'board/updateDraft', patch: { text: '숨은 갱신' } });
    expect(ctl.studentView().base).toBe('blank');
    expect(ctl.data.boardPublished.text).toBe('숨은 갱신');
  });
  it('함께 보기 타이머 중에도 타이머를 멈추지 않고 문구만 갱신', () => {
    const { ctl } = make();
    ctl.dispatch({ type: 'board/setLive', value: true });
    ctl.dispatch({ type: 'timer/start', durationSec: 60, activity: '', sound: 'none', volume: 0, mode: 'split' });
    ctl.dispatch({ type: 'board/updateDraft', patch: { text: '타이머 옆 문장' } });
    const v = ctl.studentView();
    expect(v.timer?.status).toBe('running');
    expect(v.board.text).toBe('타이머 옆 문장');
  });
  it('끄면 다시 표시 버튼을 눌러야 반영', () => {
    const { ctl } = make();
    ctl.dispatch({ type: 'board/setLive', value: true });
    ctl.dispatch({ type: 'board/setLive', value: false });
    ctl.dispatch({ type: 'board/updateDraft', patch: { text: '보류' } });
    expect(ctl.studentView().board.text).toBe('');
  });
});
