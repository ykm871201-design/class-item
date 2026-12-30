import { Icon, type IconName } from './Icon';
import { QuickTimer } from './QuickTimer';
import { createRoot } from 'react-dom/client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FullState, SoundId } from '../../shared/types';
import { ScaledStudentScreen } from '../common/StudentScreen';
import { StateCtx, act, api, dismissToast, toast, useAppState, useToasts } from './api';
import { cancelPendingSounds, playSound } from './sound';
import { nextRun } from '../../shared/schedule';
import { formatClock, formatDateTimeKo } from '../../shared/util';
import { useNow, useUiFont } from '../common/hooks';
import { BoardTab } from './BoardTab';
import { TimerTab } from './TimerTab';
import { ElectionTab } from './ElectionTab';
import { ScheduleTab } from './ScheduleTab';
import { SeatingTab } from './SeatingTab';
import { PickerTab } from './PickerTab';
import { RosterTab } from './RosterTab';
import { SettingsTab } from './SettingsTab';
import { WidgetTab } from './WidgetTab';

type Tab = 'board' | 'timer' | 'schedule' | 'seating' | 'picker' | 'election' | 'roster' | 'widget' | 'settings';
const TABS: { id: Tab; label: string; ico: IconName }[] = [
  { id: 'board', label: '칠판', ico: 'board' },
  { id: 'timer', label: '타이머', ico: 'clock' },
  { id: 'schedule', label: '예약', ico: 'bell' },
  { id: 'seating', label: '자리 배치', ico: 'grid' },
  { id: 'picker', label: '발표 뽑기', ico: 'pick' },
  { id: 'election', label: '임원 선거', ico: 'vote' },
  { id: 'roster', label: '학생 명단', ico: 'users' },
  { id: 'widget', label: '위젯', ico: 'widget' },
  { id: 'settings', label: '설정', ico: 'set' },
];

function App() {
  const [state, setState] = useState<FullState | null>(null);
  const [tab, setTab] = useState<Tab>(() => {
    try {
      return (localStorage.getItem('tab') as Tab) || 'board';
    } catch {
      return 'board';
    }
  });
  const played = useRef(new Set<string>());

  useEffect(() => {
    api().getState().then(setState);
    let lastRun: string | undefined;
    const off1 = api().onState(next => {
      const t = next.runtime.timer;
      if (t.status === 'paused' || t.status === 'idle' || (lastRun !== undefined && lastRun !== t.runId)) {
        cancelPendingSounds();
        played.current.clear();
      }
      lastRun = t.runId;
      setState(next);
    });
    const off3 = api().onNav((t) => setTab(t as Tab));
    // 타이머 종료 알림음: 같은 타이머 실행(runId)에 대해 한 번만 재생
    const off2 = api().onSound((p) => {
      if (played.current.has(p.runId)) return;
      played.current.add(p.runId);
      (window.__soundPlays ||= []).push(p.runId);
      playSound(p.sound as SoundId | 'tick', p.volume, p.at, true);
    });
    return () => {
      off1();
      off2();
      off3();
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem('tab', tab);
    } catch {
      /* ignore */
    }
  }, [tab]);

  useUiFont(state?.data.settings.uiFont);

  if (!state) return <div style={{ padding: 40 }}>불러오는 중…</div>;
  return (
    <StateCtx.Provider value={state}>
      <div className="t-app" data-theme={state.data.boardDraft.theme} data-page={tab}>
        <TopBar setTab={setTab} />
        <div><TimerFinishedBanner /></div>
        <div className="t-body">
          <nav className="t-nav" aria-label="교실 도구">
            {TABS.map((t) => (
              <button key={t.id} className={tab === t.id ? 'active' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)} data-tab={t.id}>
                <Icon name={t.ico} />
                {t.label}
                {t.id === 'schedule' && <UnreadBadge />}
                {t.id === 'settings' && state.runtime.update.status === 'available' && <span className="badge" title="새 버전이 있습니다">새 버전</span>}
              </button>
            ))}
          </nav>
          <main className="t-main" key={tab}>
            {tab === 'board' && <BoardTab />}
            {tab === 'timer' && <TimerTab />}
            {tab === 'schedule' && <ScheduleTab />}
            {tab === 'seating' && <SeatingTab key={state.data.currentClassId} />}
            {tab === 'picker' && <PickerTab />}
            {tab === 'election' && <ElectionTab />}
            {tab === 'roster' && <RosterTab />}
            {tab === 'widget' && <WidgetTab />}
            {tab === 'settings' && <SettingsTab />}
          </main>
          <SidePanel setTab={setTab} boardOpen={tab === 'board'} />
        </div>
        <Toasts />
      </div>
    </StateCtx.Provider>
  );
}

/** 타이머가 끝나면 어느 탭에 있든 닫을 때까지 보이는 알림 띠 */
function TimerFinishedBanner() {
  const { runtime } = useAppState();
  const t = runtime.timer;
  const now = useNow(1000, t.status === 'finished');
  if (t.status !== 'finished') return null;
  const ago = t.finishedAt ? formatClock(Math.max(0, now - t.finishedAt)) : '';
  return (
    <div className="alert err timer-finished-banner" role="status" data-testid="timer-finished-banner">
      <b>⏰ 타이머가 끝났습니다{t.activity ? ` (${t.activity})` : ''}</b>
      {ago && <span className="small"> · 끝난 지 {ago}</span>}
      <span className="small">{t.shown && runtime.studentWindow.visible && runtime.studentWindow.mode === 'display' ? ' · 학생 화면에 종료 안내가 표시됩니다.' : ''}</span>
      <button className="btn sm danger" style={{ marginLeft: 'auto' }} onClick={() => act('timer/close')}>
        종료 화면 닫기
      </button>
    </div>
  );
}

function UnreadBadge() {
  const s = useAppState();
  const n = s ? s.data.scheduleLog.filter((e) => !e.acknowledged).length : 0;
  return n ? <span className="badge">{n}</span> : null;
}

function TopBar({ setTab }: { setTab: (t: Tab) => void }) {
  const s = useAppState();
  const { data, runtime } = s;
  const sw = runtime.studentWindow;
  const next = useMemo(() => {
    let best: { at: number; name: string } | null = null;
    for (const sc of data.schedules) {
      const at = nextRun(sc, runtime.now, data.scheduleFired[sc.id]);
      if (at !== null && (!best || at < best.at)) best = { at, name: sc.name };
    }
    return best;
  }, [data.schedules, data.scheduleFired, Math.floor(runtime.now / 30000)]);
  const activeCount = data.schedules.filter((x) => x.enabled).length;
  const studentChip = !sw.displayAvailable && sw.mode !== 'preview' ? 'bad' : sw.visible ? 'on' : 'warn';
  const studentText = sw.mode === 'preview' && sw.visible ? '미리보기 창 표시 중' : !sw.displayAvailable ? '학생용 디스플레이 없음' : sw.visible ? `표시 중 · ${sw.displayLabel}` : `숨김 · ${sw.displayLabel}`;
  return (
    <header className="t-top">
      <span className="brand"><span className="brand-mark"><Icon name="book" /></span>교실 도구</span>
      <select value={data.currentClassId ?? ''} onChange={(e) => act('class/select', { id: e.target.value })} title="현재 학급" data-testid="class-select">
        {data.classes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} ({c.students.length}명)
          </option>
        ))}
      </select>
      <span className={`t-chip ${studentChip}`} title="학생용 화면 상태" data-testid="student-status">
        <span className="dot" />
        학생 화면: {studentText}
      </span>
      {sw.visible ? (
        <button className="btn sm ghost" onClick={() => act('student/hide')}>
          학생 화면 숨기기
        </button>
      ) : (
        <button className="btn sm ghost" onClick={() => act('student/show')}>
          학생 화면 보이기
        </button>
      )}
      <span className="spacer" />
      <button className={`t-chip ${next ? 'on' : ''}`} onClick={() => setTab('schedule')} title="다음 예약">
        <span className="dot" />
        <span>{next ? `다음 예약: ${formatDateTimeKo(next.at)} ${next.name}` : '예정된 예약 없음'}</span>
      </button>
      <span className="t-chip on" title="창을 닫아도 알림 영역에서 계속 실행되며 예약을 감시합니다">
        <span className="dot" />
        <span className="background-label">백그라운드 실행 중 · </span>예약 {activeCount}개
      </span>
    </header>
  );
}

function SidePanel({ setTab, boardOpen }: { setTab: (t: Tab) => void; boardOpen: boolean }) {
  const s = useAppState();
  const { studentView: v, runtime, data } = s;
  const cls = data.classes.find((c) => c.id === data.currentClassId);
  const desc = v.timer
    ? v.timer.mode === 'split'
      ? '칠판 + 타이머 함께 보기'
      : '전체 화면 타이머'
    : { blank: '빈 화면', board: '칠판', seating: '자리 배치', picker: '발표자 뽑기', widget: data.studentWidgetMain === 'board' ? '학생용 위젯 (큰 칸에 칠판)' : '학생용 위젯 (큰 칸에 시계)', election: v.election?.phase === 'published' ? '선거 결과' : '선거 안내' }[v.base];
  const sw = runtime.studentWindow;
  return (
    <aside className="t-side">
      <h3><Icon name="tv" />학생 화면 미리보기</h3>
      <div className="t-preview" data-testid="teacher-preview">
        <ScaledStudentScreen view={v} />
      </div>
      <div className="t-preview-note">
        {!sw.visible ? '학생 창 숨김' : sw.mode === 'preview' ? '미리보기 전용' : '학생 화면'} · <b>{desc}</b>
        {sw.alwaysOnTop && ' · 맨 위 고정'}
      </div>
      {sw.visible && sw.escHides && (
        <div className="alert info" style={{ margin: 0 }} data-testid="esc-hint">
          학생 화면이 이 모니터를 덮고 있으면, 학생 화면에서 <b>Esc</b> 키를 누르면 숨겨지고 이 창으로 돌아옵니다.
        </div>
      )}
      <div className="row view-controls">
        <button className="btn" onClick={() => act('student/base', { base: 'board', dismissTimer: true })}>
          칠판 보이기
        </button>
        <button className="btn" disabled={!cls?.seating.confirmed} onClick={() => act('student/base', { base: 'seating', confirmed: true })}>
          확정 자리
        </button>
        <button className="btn" onClick={() => act('student/base', { base: 'blank' })}>
          빈 화면
        </button>
        <button className="btn primary" onClick={() => act('student/base', { base: 'widget', main: 'clock' })} data-testid="side-student-widget">
          학생 위젯
        </button>
      </div>
      {v.base === 'widget' && (
        <div className="row">
          <span className="small muted">큰 칸:</span>
          <div className="seg">
            <button className={data.studentWidgetMain === 'clock' ? 'on' : ''} onClick={() => act('student/widgetMain', { main: 'clock' })} data-testid="sw-main-clock">
              시계
            </button>
            <button className={data.studentWidgetMain === 'board' ? 'on' : ''} onClick={() => act('student/widgetMain', { main: 'board' })}>
              칠판
            </button>
          </div>
        </div>
      )}
      {v.timer && (
        <button className="btn big danger" onClick={() => act('timer/close')}>
          타이머 닫기
        </button>
      )}
      {!sw.displayAvailable && sw.mode !== 'preview' && (
        <div className="alert warn">
          학생용 디스플레이(TV·프로젝터)가 연결되어 있지 않습니다. 연결 후 설정에서 선택하거나, 한 화면에서 시험할 때는 미리보기 창을 여세요.
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn sm" onClick={() => api().app({ type: 'preview', open: true })}>
              미리보기 창 열기
            </button>
            <button className="btn sm" onClick={() => setTab('settings')}>
              디스플레이 설정
            </button>
          </div>
        </div>
      )}
      {boardOpen && <QuickTimer onDetails={() => setTab('timer')} />}
      {runtime.notices.map((n) => (
        <div key={n.id} className={`alert ${n.level === 'error' ? 'err' : n.level === 'warn' ? 'warn' : 'info'}`}>
          {n.message}
          <div style={{ textAlign: 'right' }}>
            <button className="btn sm" onClick={() => act('notice/dismiss', { id: n.id })}>
              확인
            </button>
          </div>
        </div>
      ))}
    </aside>
  );
}

function Toasts() {
  const list = useToasts();
  return (
    <div className="toasts">
      {list.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`} role="status">
          <span>{t.text}</span>
          <button onClick={() => dismissToast(t.id)} aria-label="닫기">
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

window.addEventListener('unhandledrejection', (e) => toast('오류: ' + (e.reason?.message ?? e.reason), 'err'));
createRoot(document.getElementById('root')!).render(<App />);
