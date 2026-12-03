// 글쓰기: 커서가 위의 고정 헤더·도구줄이나 아래 저장 줄에 가리지 않게 ProseMirror 스크롤 여백을 정한다
const GAP = 24;
export function scrollRoom({ hdr, toolbar, tableTools = 0, imageTools = 0, wbar }) {
  const extra = tableTools + imageTools;          // 표·사진 도구줄 중 보이는 것
  const top = hdr + toolbar + (extra ? extra + 8 : 0) + GAP;
  const room = { top, bottom: wbar + GAP, left: 5, right: 5 };
  return { scrollMargin: room, scrollThreshold: { ...room } };
}
