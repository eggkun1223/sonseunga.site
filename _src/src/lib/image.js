// 이미지 크기 계산과 저장 경로
export function fitSize(width, height, max = 1600) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function imageKey(date, uuid) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}/${m}/${uuid}.webp`;
}
