// 주인일 때만 [data-owner] 요소를 보여 준다 (권한은 DB가 막음, 이건 화면 정리용)
export function showOwnerControls(owner) {
  for (const el of document.querySelectorAll('[data-owner]')) el.hidden = !owner;
}
