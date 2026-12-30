import { useState } from 'react';
import { formatClock } from '../../shared/util';
import { useNow } from '../common/hooks';
import { act, useAppState } from './api';
import { Icon } from './Icon';

export function QuickTimer({ onDetails }: { onDetails: () => void }) {
  const { data: { settings: s }, runtime: { timer: t } } = useAppState();
  const [minutes, setMinutes] = useState(5);
  const running = t.status === 'running';
  const now = useNow(200, running);
  const idle = t.status === 'idle';
  const remaining = idle ? minutes * 60000 : running ? Math.max(0, t.endAt - now) : t.remainingMs;
  const start = () => act('timer/start', {
    durationSec: minutes * 60, activity: s.timerActivity, mode: s.timerDisplayMode,
    sound: s.timerSound, volume: s.timerVolume, warnFrom: s.timerWarnFrom, warnVolume: s.timerWarnVolume,
  });
  const title = idle ? '타이머 시작' : running ? '일시 정지' : '이어서 시작';
  return (
    <section className="quick-timer">
      <div className="row">
        <h3><Icon name="clock" />빠른 타이머</h3>
        <button className="btn sm" onClick={onDetails}>상세 설정</button>
      </div>
      <div className="row">
        <strong>{formatClock(remaining)}</strong>
        {t.status === 'finished' ? <button className="btn" onClick={() => act('timer/close')}>종료 확인</button> :
          <button className="btn primary quick-play" title={title} aria-label={title}
            onClick={() => idle ? start() : act(running ? 'timer/pause' : 'timer/resume')}>
            <Icon name={running ? 'pause' : 'play'} />
          </button>}
      </div>
      {idle && <div className="row quick-times">
        {[1, 3, 5, 10].map(m => <button key={m} className={'btn' + (minutes === m ? ' sel' : '')} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m}분</button>)}
      </div>}
      <p className="muted small">{(idle ? s.timerDisplayMode : t.mode) === 'split' ? '칠판과 함께 보기' : '전체 화면 타이머'} · {(idle ? s.timerActivity : t.activity) || '활동명 없음'}</p>
    </section>
  );
}
