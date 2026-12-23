import { useEffect, useRef, useState } from 'react';
import { CircleNotch as Loader2 } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Xem trước .docx GIỮ NGUYÊN ĐỊNH DẠNG.
 *
 * Trước đây chỗ này dùng `mammoth.convertToHtml`, và đó là lựa chọn sai việc:
 * mammoth CỐ Ý chỉ xuất HTML ngữ nghĩa (`<p>`, `<h1>`, `<table>`) và vứt bỏ font,
 * cỡ chữ, màu, căn lề, thụt dòng, giãn dòng, độ rộng cột, header/footer, ngắt
 * trang. Nó được sinh ra để BÓC nội dung ra khỏi Word, không phải để hiển thị lại
 * một tài liệu Word — nên kết quả luôn là "văn bản thuần, mất hết căn lề", dù có
 * dán thêm bao nhiêu class Tailwind lên vùng chứa.
 *
 * `docx-preview` đi đường khác: nó đọc `styles.xml` + `numbering.xml` + `sectPr`
 * rồi sinh CSS tương ứng, dựng mỗi trang thành một `<section>` đúng khổ giấy và lề
 * thật. Đổi lại nó ghi thẳng vào DOM chứ không trả chuỗi HTML, nên phải cho nó một
 * nút trống do `ref` giữ và React tuyệt đối không được render con vào nút đó.
 *
 * Mammoth VẪN CÒN DÙNG ở `hooks/useFileThumbnail.js` — chỗ đó chỉ cần 150 ký tự
 * đầu làm thumbnail, tức đúng việc mà mammoth làm tốt nhất.
 */

// Bộ dựng (docx-preview + marked + DOMPurify, vài trăm KB) chỉ nạp khi thật sự mở một tệp Word: import
// tĩnh ở đây từng kéo nó vào cửa sổ xem trước của MỌI loại tệp (##85).
let safeDocxPromise = null;
const loadSafeDocx = () => (safeDocxPromise ??= import('../../utils/safeDocx'));

export default function DocxRenderer({ url, onDownload }) {
  const { t } = useLanguage();
  const hostRef = useRef(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!url) return undefined;

    let cancelled = false;
    setStatus('loading');
    setMessage(null);

    (async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(t('preview.docx.fetchFailed'));
        const blob = await response.blob();
        const { renderDocxSafely } = await loadSafeDocx();
        if (cancelled) return;

        const host = hostRef.current;
        if (!host) return;

        host.replaceChildren();
        await renderDocxSafely(blob, host);

        if (!cancelled) setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        console.error('[DOCX Preview Error]', err);
        setMessage(err?.message || t('preview.docx.convertFailed'));
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url, t]);

  return (
    <div className="w-full">
      {status === 'loading' && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p className="text-sm font-medium">{t('preview.docx.converting')}</p>
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-col items-center justify-center gap-3 p-6 text-center max-w-md mx-auto">
          <p className="max-w-full wrap-anywhere text-sm text-[var(--tone-danger)] font-medium">{message}</p>
          {onDownload && (
            <button
              onClick={onDownload}
              className="px-4 py-2 surface-muted text-xs font-semibold rounded-xl transition-all cursor-pointer"
            >
              {t('preview.downloadToView')}
            </button>
          )}
        </div>
      )}

      {/* Luôn nằm trong cây, chỉ ẩn đi khi chưa xong: `renderAsync` cần nút này
          có thật lúc effect chạy, mà effect thì chạy sau lượt render đầu tiên. */}
      <div ref={hostRef} className={`docx-preview-host ${status === 'ready' ? '' : 'hidden'}`} />
    </div>
  );
}
