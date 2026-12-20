import type { ChangeEvent } from 'react';
import { RefreshCw, UploadCloud } from 'lucide-react';
import type { useCccdUpload } from '../../hooks/useCccdUpload';

interface Props {
    label: string;
    hint: string;
    imageUrl?: string;
    uploader: ReturnType<typeof useCccdUpload>;
}

const linkClass = 'text-[11px] font-bold text-[#007700] hover:underline cursor-pointer';

export function CccdUploadCard({ label, hint, imageUrl, uploader }: Props) {
    const { busy, error, canForce, upload, forceUpload } = uploader;

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void upload(file);
    };
    const input = <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={handleChange} />;

    return (
        <div className="p-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 hover:bg-slate-50 transition-colors flex flex-col items-center justify-between text-center space-y-3 min-h-[190px]">
            <div className="w-full flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">{label} *</span>
                {busy && (
                    <span role="status" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#007700]">
                        <RefreshCw size={10} className="animate-spin" /> Đang kiểm tra ảnh...
                    </span>
                )}
            </div>

            {imageUrl ? (
                <div className="space-y-2">
                    <img src={imageUrl} alt={label} className="mx-auto w-32 h-20 object-cover rounded-lg border border-slate-200" />
                    <label className={linkClass}>{busy ? 'Đang kiểm tra...' : 'Đổi ảnh'}{input}</label>
                </div>
            ) : (
                <label className="cursor-pointer flex flex-col items-center justify-center flex-1 w-full py-4">
                    <UploadCloud className="text-slate-400 mb-1" size={28} />
                    <span className="text-xs font-bold text-[#007700] hover:underline">
                        {busy ? 'Đang kiểm tra...' : `Chọn ảnh ${label.toLowerCase()}`}
                    </span>
                    <span className="text-[10.5px] text-slate-400 mt-0.5">{hint}</span>
                    {input}
                </label>
            )}

            {error && <p role="alert" className="text-[11px] font-bold text-rose-700">{error}</p>}
            {canForce && (
                <button type="button" onClick={forceUpload} className={linkClass}>
                    Vẫn dùng ảnh này (quản trị viên sẽ kiểm tra kỹ hơn)
                </button>
            )}
        </div>
    );
}
