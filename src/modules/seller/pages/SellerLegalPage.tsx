import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../../../infrastructure/api/interceptors';
import { SELLER_LEGAL_VERSION, SellerLegalContent, SellerLegalSources } from '../components/register/SellerLegalContent';

const requestTypes = [
  ['ACCESS', 'Xem dữ liệu'],
  ['CORRECTION', 'Cập nhật dữ liệu'],
  ['RESTRICTION', 'Hạn chế xử lý'],
  ['WITHDRAWAL', 'Rút lại sự đồng ý'],
  ['DELETION', 'Yêu cầu xóa dữ liệu'],
  ['COMPLAINT', 'Khiếu nại'],
] as const;

interface ServiceRequest {
  _id: string;
  user_id: string;
  type: string;
  message: string;
  status: 'OPEN' | 'CLOSED';
  response?: string;
  created_at: string;
}

export function SellerLegalPage({ user }: { user: any }) {
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [type, setType] = useState('ACCESS');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const admin = user?.role?.toLowerCase() === 'admin';

  const reload = async () => {
    const res = await api.get('/seller/kyc/service-requests' + (admin ? '/all' : ''));
    setItems(res.data?.data || []);
  };

  useEffect(() => {
    if (user) void reload().catch(err => setNotice(getApiErrorMessage(err, 'Không tải được yêu cầu.')));
    else setItems([]);
  }, [user?.id, admin]);

  const submit = async () => {
    if (!message.trim()) return;
    setBusy(true);
    try {
      await api.post('/seller/kyc/service-requests', { type, message: message.trim() });
      setMessage('');
      setNotice('Đã gửi yêu cầu.');
      await reload();
    } catch (err) {
      setNotice(getApiErrorMessage(err, 'Không gửi được yêu cầu.'));
    } finally {
      setBusy(false);
    }
  };

  const respond = async (id: string) => {
    if (!responses[id]?.trim()) return;
    setBusy(true);
    try {
      await api.patch('/seller/kyc/service-requests/' + id, { response: responses[id].trim() });
      setNotice('Đã lưu phản hồi.');
      await reload();
    } catch (err) {
      setNotice(getApiErrorMessage(err, 'Không lưu được phản hồi.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-5 py-10 text-slate-800">
      <header>
        <Link to="/" className="text-sm text-emerald-700 underline">Về VietCraft</Link>
        <h1 className="mt-3 text-2xl font-bold">Điều khoản dành cho người bán</h1>
        <p className="text-sm text-slate-500">Phiên bản {SELLER_LEGAL_VERSION}</p>
        {import.meta.env.VITE_SELLER_OPERATOR_NAME && <p className="text-sm">Đơn vị vận hành {import.meta.env.VITE_SELLER_OPERATOR_NAME}</p>}
        {import.meta.env.VITE_SELLER_OPERATOR_ADDRESS && <p className="text-sm">Địa chỉ {import.meta.env.VITE_SELLER_OPERATOR_ADDRESS}</p>}
        {import.meta.env.VITE_SELLER_PRIVACY_CONTACT && <p className="text-sm">Liên hệ dữ liệu cá nhân {import.meta.env.VITE_SELLER_PRIVACY_CONTACT}</p>}
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Điều khoản dịch vụ</h2>
        <SellerLegalContent kind="terms" />
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Chính sách xử lý dữ liệu cá nhân</h2>
        <SellerLegalContent kind="privacy" />
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Văn bản tham khảo</h2>
        <SellerLegalSources />
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Gửi yêu cầu hoặc khiếu nại</h2>
        {!user ? <Link to="/login?next=%2Fseller-terms" className="text-emerald-700 underline">Đăng nhập để gửi yêu cầu</Link> : (
          <>
            <label className="block text-sm font-medium">Loại yêu cầu
              <select value={type} onChange={e => setType(e.target.value)} className="mt-1 block w-full rounded border p-2">
                {requestTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">Nội dung
              <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={2000} className="mt-1 block w-full rounded border p-2" />
            </label>
            <p className="text-xs text-slate-500">Không nhập số CCCD hoặc số tài khoản đầy đủ vào nội dung.</p>
            <button type="button" disabled={busy || !message.trim()} onClick={() => void submit()} className="rounded bg-emerald-700 px-4 py-2 text-white disabled:opacity-50">Gửi yêu cầu</button>
            <h3 className="font-bold">{admin ? 'Yêu cầu của người dùng' : 'Yêu cầu của bạn'}</h3>
            {items.map(item => (
              <article key={item._id} className="space-y-2 rounded border p-3 text-sm">
                <p className="font-semibold">{requestTypes.find(([key]) => key === item.type)?.[1] || item.type} · {item.status === 'OPEN' ? 'Đang xử lý' : 'Đã phản hồi'}</p>
                {admin && <p className="text-slate-500">Tài khoản {item.user_id}</p>}
                <p className="whitespace-pre-wrap">{item.message}</p>
                {item.response && <p className="whitespace-pre-wrap">Phản hồi VietCraft: {item.response}</p>}
                {admin && item.status === 'OPEN' && (
                  <>
                    <textarea aria-label="Phản hồi" value={responses[item._id] || ''} maxLength={2000}
                      onChange={e => setResponses(prev => ({ ...prev, [item._id]: e.target.value }))}
                      className="block w-full rounded border p-2" />
                    <button type="button" disabled={busy || !responses[item._id]?.trim()} onClick={() => void respond(item._id)}
                      className="rounded bg-emerald-700 px-3 py-1 text-white disabled:opacity-50">Gửi phản hồi và đóng</button>
                  </>
                )}
              </article>
            ))}
          </>
        )}
        {notice && <p role="status" className="text-sm">{notice}</p>}
      </section>
    </main>
  );
}
