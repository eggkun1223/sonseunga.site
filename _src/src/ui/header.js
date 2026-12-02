// 주인이면 [data-owner](글쓰기·로그아웃), 아니면 [data-guest](관리자 로그인)를 보여 준다.
// 권한은 DB가 막고, 이건 화면 정리용이다.
import { signOut } from '../api.js';

export function showOwnerControls(owner) {
  for (const el of document.querySelectorAll('[data-owner]')) el.hidden = !owner;
  for (const el of document.querySelectorAll('[data-guest]')) el.hidden = owner;
  for (const el of document.querySelectorAll('[data-logout]')) {
    el.onclick = async () => { el.disabled = true; await signOut(); location.reload(); };
  }
}
