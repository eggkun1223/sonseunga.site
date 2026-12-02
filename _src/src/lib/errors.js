// 저장 실패 원인별 안내 문구
const AUTH_CODES = new Set(['42501', 'PGRST301', 'PGRST116', 'PGRST302']);

export function saveErrorMessage(err) {
  if (err instanceof TypeError) return '연결을 확인해 주세요. 인터넷이 끊겼거나 서버가 잠시 멈췄을 수 있어요.';
  if (err?.status === 401 || err?.status === 403 || AUTH_CODES.has(err?.code)) return '로그인이 풀렸어요. 다시 로그인한 뒤 저장해 주세요.';
  if (err?.code === '23514') return '제목(200자)이나 본문이 너무 길어요. 줄인 뒤 다시 저장해 주세요.';
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
