// 로그인: 성공하면 ?next= (같은 /edu 안의 상대 경로만) 또는 목록으로
import { getSession, isOwner, signIn, signOut } from '../api.js';
import { $ } from '../ui/dom.js';
import { safeNext } from '../lib/next.js';

async function main() {
  const next = safeNext(new URLSearchParams(location.search).get('next'));
  if (isOwner(await getSession())) $('#signed').hidden = false;
  $('#logout').onclick = async () => { await signOut(); location.reload(); };
  $('#login').onsubmit = async (e) => {
    e.preventDefault();
    const email = $('#email').value.trim();
    const password = $('#password').value;
    if (!email || !password) { $('#err').textContent = '이메일과 비밀번호를 입력해 주세요'; return; }
    $('#submit').disabled = true;
    $('#err').textContent = '';
    try {
      await signIn(email, password);
      location.href = next;
    } catch (err) {
      $('#err').textContent = err.message;
      $('#submit').disabled = false;
    }
  };
}

main();
