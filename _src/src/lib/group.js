// 목록 계산: 날짜 묶음, 거르기, 주제·월별 개수. Post = { id, title, study_date 'YYYY-MM-DD', category, excerpt, status, created_at }

const byNewest = (a, b) =>
  a.study_date === b.study_date
    ? String(b.created_at).localeCompare(String(a.created_at))
    : b.study_date.localeCompare(a.study_date);

export function groupByDate(posts) {
  const groups = [];
  for (const p of [...posts].sort(byNewest)) {
    const last = groups[groups.length - 1];
    if (last && last.date === p.study_date) last.posts.push(p);
    else groups.push({ date: p.study_date, posts: [p] });
  }
  return groups;
}

export function filterPosts(posts, { category, date, month } = {}) {
  return posts.filter(
    (p) =>
      (!category || p.category === category) &&
      (!date || p.study_date === date) &&
      (!month || p.study_date.slice(0, 7) === month),
  );
}

function countBy(posts, key) {
  const m = new Map();
  for (const p of posts) m.set(key(p), (m.get(key(p)) || 0) + 1);
  return m;
}

export function categoryCounts(posts) {
  return [...countBy(posts, (p) => p.category)]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function monthCounts(posts) {
  return [...countBy(posts, (p) => p.study_date.slice(0, 7))]
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => b.month.localeCompare(a.month));
}

// 주소의 ?c=&d=&m= 를 읽되, 모양이 틀린 날짜·월은 무시한다
export function parseFilter(params) {
  const d = params.get('d') || '';
  const m = params.get('m') || '';
  return {
    category: params.get('c') || '',
    date: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d) ? d : '',
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : '',
  };
}

// 일괄 발행 대상: 임시저장 글의 id
export const draftIds = (posts) => posts.filter((p) => p.status === 'draft').map((p) => p.id);
