import { useMemo } from 'react';
import type { BoardStyle } from '../../shared/types';
import { boardFontStack } from '../../shared/fonts';
import { useFontVersion, useSize } from '../common/hooks';
import { boardArtStyle, boardLayout } from '../common/boardLayout';
import { boardFontPx } from '../common/StudentScreen';

export function BoardEditor({ board, onText, flush }: { board: BoardStyle; onText: (value: string) => void; flush: () => void }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const { innerW, innerH, padding } = boardLayout(board.theme, size.w, size.h);
  const fv = useFontVersion();
  const px = useMemo(() => boardFontPx(board, innerW - 10, innerH - 12, size.h), [board, innerW, innerH, size.h, fv]);
  return (
    <div ref={ref} className="board-scene board-canvas" data-scene={board.theme}
      style={{ ...boardArtStyle(board), backgroundColor: board.bg, color: board.color, padding, fontFamily: boardFontStack(board.theme, board.font),
        justifyContent: board.vAlign === 'top' ? 'flex-start' : board.vAlign === 'bottom' ? 'flex-end' : 'center' }}
      onClick={event => event.currentTarget.querySelector('textarea')?.focus()}>
      <textarea
        className="board-editor" spellCheck={false} rows={1} value={board.text} maxLength={5000}
        onChange={e => onText(e.target.value)} onBlur={flush}
        placeholder="여기에 문구를 입력하세요" aria-label="칠판 문구"
        style={{ fontSize: board.text.trim() ? Math.min(72, Math.max(18, px)) : 'clamp(18px, 3cqw, 30px)',
          fontWeight: board.bold ? 800 : 500, textAlign: board.align }}
        data-testid="board-input"
      />
    </div>
  );
}
