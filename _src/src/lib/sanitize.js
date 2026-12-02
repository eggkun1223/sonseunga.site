// 글 HTML 거르기 (XSS 방어). 저장할 때와 보여 줄 때 둘 다 쓴다.
// DOMPurify 훅은 쓰지 않는다: 결과 조각을 받아 이미지·링크만 따로 손본다.
import createDOMPurify from 'dompurify';

const CONFIG = {
  ALLOWED_TAGS: ['p', 'h2', 'h3', 'strong', 'em', 's', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li',
    'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr'],
  ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'colspan', 'rowspan'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
  ADD_URI_SAFE_ATTR: ['colspan', 'rowspan'],
  ALLOW_DATA_ATTR: false,
  RETURN_DOM_FRAGMENT: true,
};

const instances = new WeakMap();
function purifierFor(win) {
  if (!instances.has(win)) instances.set(win, createDOMPurify(win));
  return instances.get(win);
}

export function sanitizeHtml(html, { imageOrigin, window: win = globalThis.window } = {}) {
  const imagePrefix = `${imageOrigin}/storage/v1/object/public/edu-images/`;
  const frag = purifierFor(win).sanitize(String(html ?? ''), CONFIG);
  for (const img of [...frag.querySelectorAll('img')]) {
    if (!(img.getAttribute('src') || '').startsWith(imagePrefix)) img.remove();
  }
  for (const a of frag.querySelectorAll('a')) {
    if (a.hasAttribute('href')) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  }
  const box = win.document.createElement('div');
  box.appendChild(frag);
  return box.innerHTML;
}
