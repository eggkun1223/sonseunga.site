// 표 크기 정하기와 표 편집 명령 (글쓰기 화면과 테스트가 같이 쓴다)
import { CELL_COLORS } from './format.js';
const clamp = (v, min, max, dflt) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? dflt : Math.min(max, Math.max(min, n));
};

export const tableSize = (rows, cols) => ({ rows: clamp(rows, 1, 20, 3), cols: clamp(cols, 1, 10, 3) });

// 표 안에 커서가 있을 때 쓰는 도구. label = 버튼 글자, run(chain) = TipTap 명령
export const TABLE_ACTIONS = {
  rowBefore: { label: '위에 행', run: (c) => c.addRowBefore() },
  rowAfter: { label: '아래에 행', run: (c) => c.addRowAfter() },
  deleteRow: { label: '행 삭제', run: (c) => c.deleteRow() },
  colBefore: { label: '왼쪽에 열', run: (c) => c.addColumnBefore() },
  colAfter: { label: '오른쪽에 열', run: (c) => c.addColumnAfter() },
  deleteCol: { label: '열 삭제', run: (c) => c.deleteColumn() },
  merge: { label: '셀 합치기', run: (c) => c.mergeCells() },
  split: { label: '셀 나누기', run: (c) => c.splitCell() },
  header: { label: '머리글 행', run: (c) => c.toggleHeaderRow() },
  deleteTable: { label: '표 삭제', run: (c) => c.deleteTable() },
};

// 표 칸 색 (고른 칸 전체, 커서만 있으면 그 칸). swatch = 버튼에 칠할 class
TABLE_ACTIONS.bgNone = { label: '색 없음', swatch: 'bg-none', run: (c) => c.setCellColor(null) };
for (const [k, label] of Object.entries(CELL_COLORS)) {
  TABLE_ACTIONS[`bg${k[0].toUpperCase()}${k.slice(1)}`] = { label: `${label} 칸`, swatch: `bg-${k}`, run: (c) => c.setCellColor(k) };
}
