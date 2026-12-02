// 글쓰기 초안 관련 판단
const FIELDS = ['title', 'date', 'category', 'html'];

// 브라우저에 남은 초안이 처음 불러온 내용과 하나라도 다르면 복구할 가치가 있다
export function hasUnsaved(saved, initial) {
  if (!saved) return false;
  return FIELDS.some((k) => (saved[k] ?? '') !== (initial[k] ?? ''));
}

// 발행된 글에서 임시저장을 누르면 비공개가 된다는 걸 버튼에 적는다
export const draftLabel = (status) => (status === 'published' ? '발행 취소하고 임시저장' : '임시저장');
