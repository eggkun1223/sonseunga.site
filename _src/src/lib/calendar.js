// 월 달력 칸: 일요일 시작, 앞쪽 빈칸은 null, 길이는 7의 배수
const pad = (n) => String(n).padStart(2, '0');

export function monthGrid(year, month, countsByDate, today) {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Array(first).fill(null);
  for (let day = 1; day <= days; day++) {
    const date = `${year}-${pad(month)}-${pad(day)}`;
    cells.push({ day, date, count: countsByDate[date] || 0, isToday: date === today });
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}
