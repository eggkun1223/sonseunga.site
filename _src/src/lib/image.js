// 이미지 크기 계산과 저장 경로
export function fitSize(width, height, max = 1600) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function imageKey(date, uuid) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}/${m}/${uuid}.webp`;
}

// 브라우저 전용: 이미지 파일을 줄여 WebP Blob으로
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const MAX_BYTES = 2 * 1024 * 1024;

export async function prepareImage(file) {
  if (!TYPES.includes(file.type)) throw new Error('이미지 파일(PNG, JPG, WebP, GIF)만 올릴 수 있어요');
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.85));
  if (!blob) throw new Error('이미지를 변환하지 못했어요');
  if (blob.size > MAX_BYTES) throw new Error('이미지가 너무 커요 (2MB 이하)');
  return blob;
}
