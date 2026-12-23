/** Kiểm tra bảng màu giao diện và màu thẻ do người dùng chọn. Chạy bằng npm run contrast:check. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getCardColorVars, getCardPalette, getSwatchInk } from '../src/utils/fileColors.js';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

function rgb(hex) {
  assert.match(hex, /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i);
  const digits = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1);
  return digits.match(/../g).map((pair) => parseInt(pair, 16));
}

function luminance(color) {
  const [r, g, b] = color.map((channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function check(label, fg, bg, minimum = 4.5) {
  const a = luminance(rgb(fg));
  const b = luminance(Array.isArray(bg) ? bg : rgb(bg));
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  assert.ok(ratio >= minimum, `${label} đạt ${ratio.toFixed(2)}:1, yêu cầu ${minimum}:1`);
}

const surfaces = {};
// `backdrop-filter: contrast()` của preview-stage kéo ảnh phía sau về xám giữa trước khi phủ nền lên.
const previewContrast = Number(css.split('@utility preview-stage')[1].match(/backdrop-filter:[^;]*contrast\(([\d.]+)\)/)?.[1]);
assert.ok(previewContrast > 0 && previewContrast <= 1, 'Nền xem trước cần giảm tương phản của ảnh phía sau.');
for (const [mode, selector] of Object.entries({ light: ':root', dark: '.dark' })) {
  const block = css.split(`\n${selector} {`)[1].split('}')[0];
  const colors = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]+);/gi)].map(([, k, v]) => [k, v]));
  surfaces[mode] = colors['app-surface'];
  const previewOpacity = Number(block.match(/--preview-opacity:\s*([\d.]+)%;/)?.[1]) / 100;
  assert.ok(previewOpacity > 0 && previewOpacity < 1, `${selector}: nền xem trước cần trong suốt một phần.`);
  // Khi danh sách phía dưới chứa ảnh toàn đen (sáng) hoặc toàn trắng (tối),
  // chữ đặt trực tiếp trên nền mờ vẫn phải đọc được.
  const behind = (mode === 'light' ? 0 : 255) * previewContrast + 255 * (1 - previewContrast) / 2;
  const preview = rgb(surfaces[mode]).map((c) => Math.round(c * previewOpacity + behind * (1 - previewOpacity)));
  for (const fg of ['ink', 'stage-ink-muted', 'stage-ink-subtle']) {
    check(`${selector} ${fg} / nền xem trước`, colors[fg], preview);
  }
  for (const bg of ['app-bg', 'app-surface', 'app-sidebar', 'app-header', 'panel', 'popup', 'field',
    'row-hover', 'row-selected', 'nav-hover', 'chip-fill']) {
    for (const fg of ['ink', 'ink-muted', 'ink-subtle', 'accent']) {
      check(`${selector} ${fg} / ${bg}`, colors[fg], colors[bg]);
    }
  }
  check(`${selector} mục đang chọn`, colors['selected-ink'], colors['row-selected']);
  for (const tone of ['tone-warn', 'tone-danger']) {
    check(`${selector} ${tone}`, colors[tone], colors[`${tone}-soft`]);
  }
  check(`${selector} nút chính`, '#fff', colors.primary);
  check(`${selector} nút chính khi rê chuột`, '#fff', colors['primary-hover']);
}

// Thẻ chưa đặt màu dùng biểu tượng theo loại tệp trên nền trung tính.
const defaults = ['README', 'a.js', 'a.py', 'a.docx', 'a.xlsx', 'a.pdf', 'a.png', 'a.mp4', 'a.zip'];
for (const name of defaults) {
  const vars = getCardColorVars({ type: 'file', name });
  for (const mode of ['l', 'd']) {
    for (const state of ['surface', 'hover', 'panel']) {
      check(`${name} ${mode} ${state}`, vars[`--fc-icon-${mode}`], vars[`--fc-${state}-${mode}`], 3);
    }
  }
}

// Lấy mẫu đều trên cả ba kênh, gồm cả trắng, đen và các màu bão hoà.
let samples = 0;
const channels = Array.from({ length: 18 }, (_, i) => (i * 15).toString(16).padStart(2, '0'));
for (const r of channels) for (const g of channels) for (const b of channels) {
  const hex = `#${r}${g}${b}`;
  check(`Dấu chọn ${hex}`, getSwatchInk(hex), hex);
  for (const [mode, palette] of Object.entries(getCardPalette(hex))) {
    // Ngưỡng riêng cho các lớp trang trí, tránh thẻ cùng màu với nền trang.
    check(`${mode} ${hex} viền`, palette.border, surfaces[mode], 1.3);
    check(`${mode} ${hex} khi rê chuột`, palette.surfaceHover, palette.surface, 1.04);
    for (const surface of ['surface', 'surfaceHover', 'panel']) {
      const name = `${mode} ${hex} ${surface}`;
      const bg = rgb(palette[surface]);
      check(`${name} tên`, palette.ink, bg);
      check(`${name} thông tin`, palette.muted, bg);
      check(`${name} biểu tượng`, palette.icon, bg, 3);
      // FileCard dùng đen 5% hoặc trắng 8% phía sau nhãn đuôi tệp.
      const badge = bg.map((v) => Math.round(mode === 'light' ? 0.95 * v : 0.92 * v + 0.08 * 255));
      check(`${name} đuôi tệp`, palette.muted, badge);
    }
  }
  samples++;
}
console.log(`✓ Độ tương phản của 2 giao diện và ${samples} màu thẻ đạt ngưỡng.`);
