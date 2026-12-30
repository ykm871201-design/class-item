import { SCENES, type Scene } from '../../shared/boardThemes';
import { boardView } from '../../shared/studentView';
import { BOARD_FONTS, fontStack } from '../../shared/fonts';
import { Icon } from './Icon';
import { BoardEditor } from './BoardEditor';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardStyle, StudentView } from '../../shared/types';
import { BG_COLORS, BOARD_THEMES, TEXT_COLORS } from '../../shared/defaults';
import { ScaledStudentScreen } from '../common/StudentScreen';
import { act, api, useAppState } from './api';

export function BoardTab() {
  const { data, studentView, runtime } = useAppState();
  const sw = runtime.studentWindow;
  const d = data.boardDraft;
  const [text, setText] = useState(d.text);
  const textRef = useRef(d.text);
  const lastSent = useRef(d.text);
  const live = data.settings.boardLive;
  const timer = useRef<number | null>(null);
  const [phraseTitle, setPhraseTitle] = useState('');
  const [fontOpen, setFontOpen] = useState(false);

  // 문구 불러오기·지우기 등 외부 변경 반영
  useEffect(() => {
    if (d.text !== lastSent.current) {
      lastSent.current = d.text;
      textRef.current = d.text;
      setText(d.text);
    }
  }, [d.text]);

  const flush = async (t = textRef.current) => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    if (t !== lastSent.current) {
      lastSent.current = t;
      await act('board/updateDraft', { patch: { text: t } });
    }
  };
  const onText = (t: string) => {
    textRef.current = t;
    setText(t);
    if (timer.current) window.clearTimeout(timer.current);
    // 자동 저장 (실시간 반영 중에는 더 짧게 → 입력하는 대로 학생 화면에 보임)
    timer.current = window.setTimeout(() => flush(t), live ? 120 : 300);
  };
  useEffect(() => () => void flush(), []); // 탭을 떠날 때 저장

  const patch = (p: Partial<BoardStyle>) => act('board/updateDraft', { patch: p });
  const scene = d.theme && d.theme !== 'plain' ? d.theme : null;
  const transparency = scene ? d.artTransparency?.[scene] ?? SCENES[scene].transparency : 0;
  const setTransparency = (value: number) => {
    if (scene) void patch({ artTransparency: { ...d.artTransparency, [scene]: value } });
  };
  const toggleLive = async () => {
    await flush();
    await act('board/setLive', { value: !live }, live ? '실시간 반영을 껐습니다. 이제 ‘학생 화면에 표시’를 눌러야 반영됩니다.' : '실시간 반영을 켰습니다.');
  };
  const publish = async () => {
    await flush();
    await act('board/publish', {}, '학생 화면에 표시했습니다.');
  };
  const clear = async () => {
    if (!text.trim() || (await api().confirm({ message: '작성 중인 칠판 내용을 모두 지울까요?', detail: live ? '실시간 반영 중이라 학생 화면 칠판도 함께 지워집니다.' : '학생 화면에 이미 표시된 내용은 ‘학생 화면에 표시’를 누르기 전까지 그대로 유지됩니다.', ok: '지우기' }))) {
      if (timer.current) window.clearTimeout(timer.current);
      lastSent.current = '';
      textRef.current = '';
      setText('');
      await act('board/clearDraft');
    }
  };

  const draftLive = useMemo<BoardStyle>(() => ({ ...d, text }), [d, text]);
  const draftView: StudentView = { base: 'board', board: boardView(draftLive), seating: null, picker: null, timer: null };
  const differs = JSON.stringify(draftView.board) !== JSON.stringify(boardView(data.boardPublished));
  const fullTimer = studentView.timer?.mode === 'full';
  const showingBoard = !fullTimer && (studentView.timer?.mode === 'split' || studentView.base === 'board' ||
    (studentView.base === 'widget' && data.studentWidgetMain === 'board'));
  const onDisplay = sw.visible && sw.mode === 'display' && showingBoard;

  return (
    <div className="board-page">
      <header className="board-heading">
        <h1 className="t-title">큰 글씨 칠판</h1>
        <div role="group" aria-label="칠판 테마" className="scene-list">
          {(Object.keys(SCENES) as Scene[]).map(key => {
            const scene = SCENES[key];
            return (
              <button key={key} data-choice={key} aria-pressed={key === d.theme}
                onClick={() => patch({ theme: key, bg: scene.bg, color: scene.color })}>
                <span className="board-scene" data-scene={key} style={{ backgroundColor: scene.bg }} />
                {scene.label}
              </button>
            );
          })}
        </div>
      </header>

      <section className="card board-composer">
        <div className="row board-tools">
          <button className="btn sm" aria-pressed={d.autoFit} onClick={() => patch({ autoFit: !d.autoFit })}>
            {d.autoFit ? '자동 크기' : '수동 ' + d.fontSize + '%'}
          </button>
          <button className={'btn sm' + (d.bold ? ' sel' : '')} aria-pressed={d.bold} aria-label="굵게" title="굵게" onClick={() => patch({ bold: !d.bold })}><b>B</b></button>
          {(['left', 'center'] as const).map(key => (
            <button key={key} className={'btn sm' + (d.align === key ? ' sel' : '')} aria-pressed={d.align === key}
              title={key === 'left' ? '왼쪽 정렬' : '가운데 정렬'} onClick={() => patch({ align: key })}><Icon name={key} size={18} /></button>
          ))}
          <div className="swatches">
            {(d.theme === 'night' ? ['#ffffff', '#98efff', '#ffd986', '#ffacc4', '#c3baff'] :
              [d.theme && d.theme !== 'plain' ? SCENES[d.theme].color : '#1f2328', '#2053c4', '#bb2543', '#08714c', '#7430b4']).map(c => (
              <button key={c} className={'swatch' + (d.color === c ? ' on' : '')} style={{ background: c }}
                onClick={() => patch({ color: c })} aria-label={'글자색 ' + c} aria-pressed={d.color === c} />
            ))}
          </div>
          <button className={'btn sm' + (fontOpen ? ' sel' : '')} aria-expanded={fontOpen} onClick={() => setFontOpen(!fontOpen)} title="칠판 글꼴 고르기" data-testid="board-font">
            글꼴
          </button>
          <button className="btn sm erase-board" onClick={clear} title="내용 전체 지우기" aria-label="내용 전체 지우기"><Icon name="erase" size={18} />지우기</button>
        </div>
        {fontOpen && (
          <div className="font-chips" role="group" aria-label="칠판 글꼴">
            {BOARD_FONTS.map(f => {
              const on = f.id === (d.font ?? 'theme');
              return (
                <button key={f.id} className={on ? 'on' : ''} aria-pressed={on} data-board-font={f.id}
                  style={{ fontFamily: f.id === 'theme' ? undefined : fontStack(f.id), fontWeight: 700 }} onClick={() => patch({ font: f.id })}>
                  {f.name}
                </button>
              );
            })}
          </div>
        )}
        {scene && (
          <div className="art-transparency">
            <label htmlFor="board-transparency">그림 투명도</label>
            <span>진하게</span>
            <input id="board-transparency" type="range" min={0} max={100} value={transparency}
              aria-valuetext={`${transparency}%`} onChange={e => setTransparency(e.target.valueAsNumber)} />
            <span>연하게</span>
            <output htmlFor="board-transparency">{transparency}%</output>
            <button className="btn sm" disabled={transparency === SCENES[scene].transparency}
              onClick={() => setTransparency(SCENES[scene].transparency)}>기본값</button>
          </div>
        )}
        <BoardEditor board={draftLive} onText={onText} flush={() => void flush()} />
        <div className="row board-actions">
          <button className="live-switch" role="switch" aria-checked={live} onClick={toggleLive}
            data-testid="board-live" title="켜 두면 입력 내용이 학생 화면에 바로 보입니다">
            <span />실시간 반영{live ? ' 중' : ''}
          </button>
          <span className="small muted">{text.length}자 · 자동 저장</span>
          <button className="btn big primary" onClick={publish} data-testid="board-publish" disabled={live && onDisplay}>
            <Icon name="send" />학생 화면에 표시
          </button>
        </div>
        <div style={{ marginTop: 8 }}>
          {!onDisplay ? (
            <div className="alert warn">{!sw.visible ? '학생 창이 닫혀 있거나 숨겨져 있습니다.' : sw.mode === 'preview' ? '미리보기 창만 열려 있습니다.' : '다른 화면을 표시하고 있습니다.'} {live ? '입력 내용은 공개본에 바로 반영됩니다.' : differs ? '편집본과 공개본이 다릅니다.' : '편집본과 공개본이 같습니다.'}</div>
          ) : live ? (
            <div className="alert ok">실시간 반영 중입니다. 입력한 내용이 학생 화면에 바로 보입니다.</div>
          ) : differs ? (
            <div className="alert warn">작성 중인 내용이 학생 화면과 다릅니다. ‘학생 화면에 표시’를 누르거나 ‘실시간 반영’을 켜면 반영됩니다.</div>
          ) : (
            <div className="alert ok">학생 화면에 표시된 내용과 같습니다.</div>
          )}
          {sw.visible && fullTimer && <div className="alert info">지금은 전체 화면 타이머가 표시 중입니다. 표시한 칠판 문구는 타이머를 닫으면 바로 보입니다.</div>}
          {sw.visible && studentView.timer?.mode === 'split' && <div className="alert info">칠판 + 타이머 함께 보기 중입니다. 표시를 누르면 타이머는 그대로 두고 문구만 바뀝니다.</div>}
          {sw.visible && studentView.base === 'widget' && <div className="alert info">학생 화면에 학생용 위젯이 떠 있습니다. ‘학생 화면에 표시’를 누르면 위젯의 큰 시계 자리에 칠판이 뜹니다. 시계로 되돌리려면 오른쪽 ‘큰 칸: 시계’를 누르세요.</div>}
        </div>
      </section>

      <section className="card phrase-panel">
        <h2>자주 쓰는 문구</h2>
        <div className="phrase-list">
          {data.phrases.map((p, i) => (
            <div className="phrase-card" key={p.id}>
              <button className="phrase-load" title={'불러오기 · ' + p.title} onClick={() => act('phrase/load', { id: p.id })}>
                <span><Icon name={(['book', 'star', 'users', 'cup'] as const)[i % 4]} /></span>
                <b>{p.title}</b>
                <small>{p.text}</small>
              </button>
              <button className="delete-phrase" aria-label={p.title + ' 삭제'} title="문구 삭제"
                onClick={async () => {
                  if (await api().confirm({ message: '‘' + p.title + '’ 문구를 삭제할까요?', ok: '삭제' })) act('phrase/delete', { id: p.id });
                }}>×</button>
            </div>
          ))}
        </div>
        <div className="row">
          <input type="text" placeholder="저장할 이름 (비우면 첫 줄)" value={phraseTitle} onChange={(e) => setPhraseTitle(e.target.value)} style={{ flex: 1 }} />
          <button
            className="btn"
            onClick={async () => {
              await flush();
              const r = await act('phrase/save', { title: phraseTitle, text }, '문구를 저장했습니다.');
              if (r.ok) setPhraseTitle('');
            }}
          >
            지금 문구 저장
          </button>
        </div>
      </section>

      <section className="card">
        <h2>글자와 색 <span className="hint">배경색을 고르면 그림이 사라집니다.</span></h2>
        <div className="row">
          <label className="inline">
            <input type="checkbox" checked={d.autoFit} onChange={(e) => patch({ autoFit: e.target.checked })} />
            화면에 맞춰 자동 크기
          </label>
          <span className="field-label" style={{ marginLeft: 12 }}>
            글자 크기
          </span>
          <input type="range" min={3} max={40} value={d.fontSize} disabled={d.autoFit} onChange={(e) => patch({ fontSize: Number(e.target.value) })} />
          <span className="small muted">{d.autoFit ? '자동' : `화면 높이의 ${d.fontSize}%`}</span>
        </div>
        <div className="row">
          <span className="field-label">세로</span>
          <div className="seg" data-testid="board-valign">
            {(
              [
                ['top', '위쪽'],
                ['middle', '가운데'],
                ['bottom', '아래쪽'],
              ] as const
            ).map(([v, label]) => (
              <button key={v} className={(d.vAlign ?? 'middle') === v ? 'on' : ''} onClick={() => patch({ vAlign: v })} data-valign={v}>
                {label}
              </button>
            ))}
          </div>
          {d.autoFit && <span className="small muted">자동 크기는 글이 칸을 꽉 채워 위·아래 차이가 작을 수 있습니다</span>}
        </div>
        <div className="row">
          <span className="field-label">추천 색 조합</span>
          {BOARD_THEMES.map((t) => (
            <button key={t.name} className="theme-btn" title={t.name} style={{ background: t.bg, color: t.color, outline: d.bg === t.bg && d.color === t.color ? '3px solid #1f6feb' : undefined }} onClick={() => patch({ bg: t.bg, color: t.color })}>
              가나다
            </button>
          ))}
        </div>
        <div className="row">
          <span className="field-label">글자색</span>
          <div className="swatches">
            {TEXT_COLORS.map((c) => (
              <button key={c} className={`swatch ${d.color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => patch({ color: c })} aria-label={c} />
            ))}
            <input type="color" value={d.color} onChange={(e) => patch({ color: e.target.value })} title="직접 고르기" />
          </div>
        </div>
        <div className="row">
          <span className="field-label">배경색</span>
          <div className="swatches">
            {BG_COLORS.map((c) => (
              <button key={c} className={`swatch ${d.bg === c ? 'on' : ''}`} style={{ background: c }} onClick={() => patch({ bg: c })} aria-label={c} />
            ))}
            <input type="color" value={d.bg} onChange={(e) => patch({ bg: e.target.value })} title="직접 고르기" />
          </div>
        </div>
      </section>
      <section className="card">
        <h2>편집 중 미리보기 <span className="hint">{live ? '실시간 반영 중' : differs ? '아직 공개하지 않은 변경 사항' : '공개본과 같음'}</span></h2>
        <div className="draft-preview"><ScaledStudentScreen view={draftView} /></div>
      </section>
    </div>
  );
}
