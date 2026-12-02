// 글 요약과 날짜 표시
const ENTITIES = { '&nbsp;': ' ', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' };

export function excerptFromHtml(html, max = 160) {
  const text = String(html)
    .replace(/<(br|\/p|\/h[1-6]|\/li|\/tr|\/pre|\/blockquote)[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&lt;|&gt;|&quot;|&#39;|&amp;/g, (e) => ENTITIES[e])
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export function formatDate(ymd) {
  const [y, m, d] = ymd.split('-');
  return { md: `${m}.${d}`, y };
}
