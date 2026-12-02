// 글 보기·미리보기: 에디터가 저장한 colwidth 숫자대로 칸 너비를 다시 정한다 (style은 저장하지 않음)
export function applyColWidths(root) {
  for (const cell of root.querySelectorAll('td[colwidth], th[colwidth]')) {
    const total = cell.getAttribute('colwidth').split(',').map(Number).filter((n) => n > 0).reduce((a, b) => a + b, 0);
    if (total) cell.style.width = `${total}px`;
  }
}
