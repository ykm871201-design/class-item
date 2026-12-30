import { expect, it } from 'vitest';
import { Controller, type Ports } from '../src/main/controller';
import { defaultData } from '../src/shared/defaults';

function fixture(data = defaultData(), mode: 'display' | 'preview' | 'none' = 'display') {
  const due: Array<number | undefined> = [];
  const ports: Ports = {
    persist() {}, persistNow() {}, applyTopmost() {}, notify() {}, broadcast() {},
    hideStudent() {}, showStudent: () => mode !== 'none', displays: () => [],
    playSound: ({ at }) => due.push(at),
    studentWindowStatus: () => ({
      visible: mode !== 'none', mode, fullscreen: true, displayAvailable: mode === 'display',
      displayLabel: 'TV', alwaysOnTop: true,
    }),
  };
  const ctl = new Controller(data, ports, { appVersion: 'test', userDataPath: '' });
  const act = (type: string, args: Record<string, unknown> = {}) => ctl.dispatch({ type, ...args });
  return { ctl, act, due };
}

function votingClass() {
  const { ctl, act } = fixture();
  const other = ctl.cls.id;
  const current = act('class/add', { name: '선거 학급' }).id;
  const pin = '1234'; // 임시 테스트 데이터
  act('students/import', { mode: 'append', text: '1 가학생\n2 나학생' });
  const id = act('election/create').id;
  act('election/setPin', { pin });
  for (const student of ctl.cls.students) {
    expect(act('election/addCandidate', { id, studentId: student.id }).ok).toBe(true);
  }
  expect(act('election/start', { id, pin }).ok).toBe(true);
  return { ctl, act, id, pin, current, other };
}

it('교체할 명단에 유효한 행이 없으면 원래 명단을 보존한다', () => {
  const { ctl, act } = fixture();
  act('students/import', { mode: 'append', text: '1 가학생\n2 나학생' });
  const before = structuredClone(ctl.cls.students);
  expect(before).toHaveLength(2);
  const result = act('students/import', { mode: 'replace', text: '0\t다학생' });
  expect(ctl.cls.students).toEqual(before);
  expect(result.ok).toBe(false);
});

it('투표가 진행 중인 학급을 삭제할 수 없다', () => {
  const { ctl, act, current } = votingClass();
  const result = act('class/delete', { id: current });
  expect(ctl.data.classes.some(c => c.id === current)).toBe(true);
  expect(result.ok).toBe(false);
});

it('학급을 전환하면 이전 반의 공개 선거가 학생 화면에서 사라진다', () => {
  const { ctl, act, id, pin, other } = votingClass();
  expect(act('election/close', { id, pin }).ok).toBe(true);
  expect(act('election/publish', { id }).ok).toBe(true);
  expect(ctl.studentView().election?.phase).toBe('published');
  act('class/select', { id: other });
  expect(ctl.cls.id).toBe(other);
  expect(ctl.studentView().election).toBeNull();
  expect(act('election/show', { id }).ok).toBe(false);
  expect(act('election/publish', { id }).ok).toBe(false);
});

it('학급이 이미 삭제된 투표는 접수 기록을 보존하고 PIN으로 마감할 수 있다', () => {
  const { ctl, id, current, other, pin } = votingClass();
  const e = ctl.elections.find(id)!;
  expect(ctl.elections.openBallot(id).ok).toBe(true);
  expect(ctl.elections.submit(e.openBallot!.token, [e.candidates[0].id], false).saved).toBe(true);
  const data = structuredClone(ctl.data);
  data.currentClassId = other;
  data.classes = data.classes.filter(c => c.id !== current);
  const restored = fixture(data);
  restored.ctl.elections.recoverOnLoad();
  expect(data.classes.filter(c => c.id === current)).toHaveLength(1);
  restored.act('class/select', { id: current });
  expect(restored.act('election/close', { id, pin: '9999' }).ok).toBe(false);
  expect(restored.act('election/close', { id, pin }).ok).toBe(true);
  expect(restored.ctl.elections.find(id)?.tally).toEqual(e.tally);
});

it('오류가 섞인 교체와 이전 학급의 요청은 명단과 고정 자리를 변경하지 않는다', () => {
  const { ctl, act } = fixture();
  const classId = ctl.cls.id;
  act('student/add', { name: '가학생' });
  act('seating/setFixed', { seatId: 'r0c0', studentId: ctl.cls.students[0].id });
  const before = structuredClone(ctl.cls);
  for (const text of ['1 나학생\n1 다학생', '1 나학생\n2', '1 나학생\n0 다학생']) {
    expect(act('students/import', { classId, mode: 'replace', text }).ok).toBe(false);
    expect(ctl.cls).toEqual(before);
  }
  act('class/add', { name: '새 학급' });
  expect(act('students/import', { classId, mode: 'append', text: '1 나학생' }).ok).toBe(false);
  expect(ctl.cls.students).toHaveLength(0);
});

it('칠판 공개본 변경과 미연결, 미리보기, 타이머 가림 상태를 구분한다', () => {
  for (const mode of ['none', 'preview', 'display'] as const) {
    const { ctl, act } = fixture(defaultData(), mode);
    act('board/updateDraft', { patch: { text: '공개본' } });
    expect(act('board/publish').output).toBe(mode === 'none' ? 'unavailable' : mode);
    expect(ctl.studentView().board.text).toBe('공개본');
  }
  const { act } = fixture();
  act('timer/start', { durationSec: 30, mode: 'full' });
  expect(act('board/publish').output).toBe('covered');
  act('timer/setMode', { mode: 'split' });
  expect(act('board/publish').output).toBe('display');
});

it('확정 배치를 저장하면 최신 추첨 결과로 대체되지 않는다', () => {
  const { ctl, act } = fixture();
  act('students/import', { mode: 'append', text: '1 가학생\n2 나학생' });
  expect(act('seating/draw').ok).toBe(true);
  expect(act('seating/confirm').ok).toBe(true);
  const seat = ctl.cls.seating;
  seat.draft!.assignment = {};
  expect(act('seating/save', { source: 'confirmed' }).ok).toBe(true);
  expect(seat.saved[0].assignment).toEqual(seat.confirmed!.assignment);
  expect(seat.saved[0].assignment).not.toEqual(seat.draft!.assignment);
});

it('종료 200ms 전에 멈추고 재개하면 변경된 종료 시각에 알림을 요청한다', () => {
  const { ctl, act, due } = fixture();
  let now = 10_000;
  ctl.now = () => now;
  act('timer/start', { durationSec: 5, sound: 'chime', volume: 70 });
  now = 14_750;
  ctl.tick();
  now = 14_800;
  act('timer/pause');
  now = 18_000;
  act('timer/resume');
  now = 18_200;
  ctl.tick();
  expect(ctl.rt.timer.status).toBe('finished');
  // 이전 소리의 실제 취소는 렌더러의 오디오 테스트에서 별도 검증한다.
  expect(due).toContain(18_200);
});
