import { neutralizeUnsafeLinks } from './safeMarkdown.js';

/**
 * Dựng tệp .docx do NGƯỜI KHÁC gửi mà không cho nó chạy script trong origin của app.
 *
 * `docx-preview` chép khá nguyên văn những gì nằm trong tệp. Hai chỗ thành lỗ hổng:
 *   • `altChunk` — Word cho nhúng cả một trang HTML vào tài liệu, và thư viện dựng nó thành
 *     `<iframe srcdoc>` KHÔNG sandbox. Khung đó cùng origin với app: chỉ cần mở xem trước là script
 *     trong tệp đọc được access token và chiếm tài khoản. Bật mặc định, nên phải tắt tường minh.
 *   • hyperlink `javascript:…` — xem `neutralizeUnsafeLinks`.
 *
 * `stripActiveContent` là lớp thứ hai: bản sau của thư viện có thêm một đường dựng khung khác thì nó
 * vẫn bị gỡ. (Gỡ SAU khi dựng không đủ một mình — khung `srcdoc` có thể kịp chạy — nên cần cả hai.)
 */
const RENDER_OPTIONS = {
  className: 'docx',
  // Bọc mỗi trang trong một `<section>` riêng — đây chính là thứ dựng lại
  // khổ giấy và lề, bỏ đi là quay về một khối văn bản chảy tràn.
  inWrapper: true,
  breakPages: true,
  ignoreWidth: false,
  ignoreHeight: false,
  ignoreFonts: false,
  renderHeaders: true,
  renderFooters: true,
  renderFootnotes: true,
  renderEndnotes: true,
  renderAltChunks: false,
  // Ảnh nhúng thành data URL: `blob:` sống theo vòng đời object URL và
  // đã có lúc ảnh biến mất trước cả khi người dùng cuộn tới.
  useBase64URL: true,
  trimXmlDeclaration: true,
};

const ACTIVE_ELEMENTS = 'iframe, frame, object, embed, script, base, meta, link, form';

/** Gỡ mọi thứ chạy được khỏi một cây DOM do thư viện dựng từ tệp người dùng. */
export function stripActiveContent(root) {
  root.querySelectorAll(ACTIVE_ELEMENTS).forEach((el) => el.remove());
  root.querySelectorAll('*').forEach((el) => {
    for (const { name } of [...el.attributes]) {
      if (/^on/i.test(name) || name === 'srcdoc') el.removeAttribute(name);
    }
  });
  neutralizeUnsafeLinks(root);
}

// Nạp theo yêu cầu: thư viện này cộng `jszip` là vài trăm KB, người mở một tấm ảnh không phải tải.
let docxPreviewPromise = null;
const loadDocxPreview = () => (docxPreviewPromise ??= import('docx-preview'));

/** Mặc định của trình duyệt chừa lề trong ô bảng… Tailwind xoá chúng ở ngoài kia, trong này phải tự xoá. */
const RESET_CSS = `
:where(*) { box-sizing: border-box; margin: 0; padding: 0; }
:where(table) { border-collapse: collapse; }
:where(img, svg) { display: block; vertical-align: middle; }
:where(img) { max-width: 100%; height: auto; }
`;

/** Phần vỏ của trang giấy. Nằm trong shadow root nên CSS của app (`index.css`) không với tới. */
const SHELL_CSS = `
div.docx-wrapper { background: transparent; padding: 0; gap: 1.5rem; align-items: safe center; }
div.docx-wrapper > section.docx { margin-bottom: 0; border-radius: 0.5rem; box-shadow: 0 12px 40px rgba(2, 6, 23, 0.35); }
`;

/**
 * Nạp phông nhúng trong tệp. Trình duyệt bỏ qua `@font-face` nằm trong shadow root, mà văn bản cũ gõ bằng
 * .VnTime không có phông là đọc không ra chữ — nên phải nạp ở cấp trang. Không cho đè phông của chính app.
 */
let documentFonts = [];
function loadEmbeddedFonts(styleRoot) {
  documentFonts.forEach((font) => document.fonts.delete(font));
  documentFonts = [];
  if (typeof FontFace === 'undefined') return;
  const appFonts = getComputedStyle(document.body).fontFamily.toLowerCase();
  for (const { textContent: css } of styleRoot.querySelectorAll('style')) {
    if (!css.trimStart().startsWith('@font-face')) continue;
    const family = /font-family:\s*["']?([^"';}]+)/.exec(css)?.[1].trim();
    const source = /url\(["']?(data:[\w/.+-]+;base64,[\w+/=]+)["']?\)/.exec(css)?.[1];
    if (!family || !source || appFonts.includes(family.toLowerCase())) continue;
    const font = new FontFace(family, `url(${source})`, {
      weight: /font-weight:\s*bold/.test(css) ? 'bold' : 'normal',
      style: /font-style:\s*italic/.test(css) ? 'italic' : 'normal',
    });
    documentFonts.push(font);
    document.fonts.add(font);
  }
}

/**
 * Tài liệu được dựng trong một SHADOW ROOT, và `host` bị khoá `contain: layout paint`.
 *
 * Thư viện chép giá trị trong `styles.xml` thẳng vào thẻ `<style>`, nên một "màu chữ" soạn khéo là CSS tuỳ
 * ý: che cả trang bằng một màn đăng nhập giả. Trong shadow root, CSS đó không chọn được phần tử nào của
 * app; còn `position: fixed` thì bị `contain` nhốt trong khung. `contain` đặt ở `host` (nằm NGOÀI shadow
 * root) vì luật `:host { … !important }` của tệp chỉ với tới được phần tử mang shadow root.
 *
 * @param {Blob|ArrayBuffer|Uint8Array} data nội dung tệp .docx
 * @param {HTMLElement} host nút nhận tài liệu — nội dung cũ bị thay
 */
export async function renderDocxSafely(data, host) {
  const { renderAsync } = await loadDocxPreview();
  const frame = document.createElement('div');
  const root = frame.attachShadow({ mode: 'open' });
  const styles = document.createElement('div');
  const body = document.createElement('div');
  root.append(styleElement(RESET_CSS), styles, body);

  await renderAsync(data, body, styles, RENDER_OPTIONS);
  stripActiveContent(root);
  loadEmbeddedFonts(styles);
  root.append(styleElement(SHELL_CSS));

  // Mục lục / liên kết nội bộ: trình duyệt không tìm `#id` bên trong shadow root.
  root.addEventListener('click', (event) => {
    const href = event.target.closest?.('a[href^="#"]')?.getAttribute('href');
    if (!href) return;
    event.preventDefault();
    root.getElementById(decodeURIComponentSafe(href.slice(1)))?.scrollIntoView({ block: 'start' });
  });

  host.style.contain = 'layout paint';
  host.replaceChildren(frame);
}

function styleElement(css) {
  const style = document.createElement('style');
  style.textContent = css;
  return style;
}

function decodeURIComponentSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
