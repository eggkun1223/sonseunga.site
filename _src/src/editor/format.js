// 정렬과 표 칸 색. style 속성은 거르기에서 막히므로 정해진 class(ta-*, bg-*)로 저장한다.
import { Extension, InputRule } from '@tiptap/core';

export const ALIGNS = ['center', 'right'];                       // 왼쪽은 기본값이라 class 없음
export const IMAGE_SIZES = { 25: '작게', 50: '중간', 75: '크게', 100: '원래 크기' }; // 글 폭 대비 %, 100은 class 없음
const SIZED = ['25', '50', '75'];
export const CELL_COLORS = { gray: '회색', yellow: '노랑', green: '초록', blue: '파랑', red: '빨강' };

const classAttr = (name, prefix, values) => ({
  [name]: {
    default: null,
    parseHTML: (el) => values.find((v) => el.classList.contains(prefix + v)) ?? null,
    renderHTML: (attrs) => (attrs[name] ? { class: prefix + attrs[name] } : {}),
  },
});

export const Format = Extension.create({
  name: 'format',
  addGlobalAttributes() {
    return [
      { types: ['paragraph', 'heading'], attributes: classAttr('textAlign', 'ta-', ALIGNS) },
      { types: ['image'], attributes: classAttr('size', 'w-', SIZED) },
      { types: ['tableCell', 'tableHeader'], attributes: classAttr('cellColor', 'bg-', Object.keys(CELL_COLORS)) },
    ];
  },
  // 글을 쓰다 '->' 를 치면 → 로 바꾼다 (코드 블록 안에서는 tiptap 이 규칙을 건너뛴다)
  addInputRules() {
    return [new InputRule({
      find: /->$/,
      handler: ({ state, range }) => { state.tr.insertText('→', range.from, range.to); },
    })];
  },
  addCommands() {
    return {
      // 'left' 또는 모르는 값 → 기본(왼쪽). 표 칸을 여러 개 골랐으면 그 안 문단 모두에 적용
      setTextAlign: (align) => ({ commands }) => {
        const v = ALIGNS.includes(align) ? align : null;
        const p = commands.updateAttributes('paragraph', { textAlign: v });
        const h = commands.updateAttributes('heading', { textAlign: v });
        return p || h;
      },
      setImageSize: (size) => ({ commands }) =>
        commands.updateAttributes('image', { size: SIZED.includes(String(size)) ? String(size) : null }),
      setCellColor: (color) => ({ commands }) =>
        commands.setCellAttribute('cellColor', color in CELL_COLORS ? color : null),
    };
  },
});
