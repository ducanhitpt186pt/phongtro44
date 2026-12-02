// Lưu ảnh (hóa đơn, hồ sơ khách) thẳng vào ứng dụng "Ảnh" trên iPhone / iPad / Android.
// Trang web KHÔNG có cách tự xin quyền vào thư viện ảnh. Cách chuẩn duy nhất: mở bảng Chia sẻ của điện thoại
// → người dùng bấm "Lưu hình ảnh" / "Lưu N hình ảnh". Lần đầu, iPhone tự hỏi "Cho phép thêm vào Ảnh?" (nếu cần) → bấm Cho phép.
// Máy tính (không có bảng chia sẻ ảnh) thì tải file như cũ.
import { html, openModal, closeModal, toast } from './util.js';
import { acts } from './ui.js';
import { icon } from './icons.js';

const touch = () => typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
export const canSaveToPhotos = (files) => { try { return touch() && !!navigator.canShare && navigator.canShare({ files }); } catch { return false; } };

function downloadAll(files) {
  files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, i * 800));
}

let pending = null; // ảnh chờ người dùng bấm lại (khi điện thoại chặn vì tạo ảnh lâu)
async function share(files, title) {
  try { await navigator.share({ files, title }); return 'shared'; }
  catch (e) { if (e.name === 'AbortError') return 'cancelled'; if (e.name === 'NotAllowedError') return 'need-tap'; return 'error'; }
}
// files: mảng File (image/jpeg). Trả về 'shared' | 'cancelled' | 'downloaded' | 'need-tap'
export async function savePhotos(files, { title = 'Lưu ảnh' } = {}) {
  if (canSaveToPhotos(files)) {
    const r = await share(files, title);
    if (r === 'shared' || r === 'cancelled') return r;
    if (r === 'need-tap') {
      // Tạo ảnh mất vài giây nên iPhone không coi là "vừa bấm nút" → hỏi bấm thêm 1 lần.
      pending = { files, title };
      openModal('Ảnh đã sẵn sàng', html`<p>Đã tạo xong <b>${files.length}</b> ảnh. Bấm nút dưới, rồi chọn <b>"${files.length > 1 ? `Lưu ${files.length} hình ảnh` : 'Lưu hình ảnh'}"</b> để lưu vào ứng dụng <b>Ảnh</b>.</p>
        <p class="muted small">Nếu iPhone hỏi "Cho phép thêm vào Ảnh?" thì bấm <b>Cho phép</b>.</p>
        <button class="btn primary big block" data-act="photos-save">${icon('photo', '1.15em')} LƯU VÀO ẢNH</button>`);
      return 'need-tap';
    }
  }
  downloadAll(files); return 'downloaded';
}
acts['photos-save'] = async () => {
  if (!pending) return closeModal(); const { files, title } = pending; const r = await share(files, title);
  if (r === 'error' || r === 'need-tap') { downloadAll(files); toast('Điện thoại không mở được bảng chia sẻ – đã tải ảnh về mục Tải xuống', 'err'); }
  pending = null; closeModal();
};
