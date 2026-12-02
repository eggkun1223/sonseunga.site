// 로그인 뒤 돌아갈 곳: 같은 /edu 폴더 안의 페이지 이름만 허용 (외부 주소·상위 폴더·스킴 차단)
export function safeNext(raw) {
  return raw && /^[a-z]+\.html(?:\?[\w=&%-]*)?$/i.test(raw) ? raw : './';
}
