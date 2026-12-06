import { useState } from 'react';
import { Button } from 'antd';
import { ImagePlus, Video, X } from 'lucide-react';

import { refundService } from '../../../order/services/refundService';
import { getApiErrorMessage } from '../../../../infrastructure/api/interceptors';
import { isVideoUrl } from './refundMeta';

const RULES = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp'], max: 10, limit: 3, accept: 'image/jpeg,image/png,image/webp', label: 'ảnh' },
  video: { types: ['video/mp4', 'video/webm', 'video/quicktime'], max: 50, limit: 1, accept: 'video/mp4,video/webm,video/quicktime', label: 'video' },
} as const;

export function RejectEvidencePicker({ value, onChange }: { value: string[]; onChange: (urls: string[]) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const upload = async (files: FileList | null, kind: 'image' | 'video') => {
    const picked = Array.from(files || []);
    if (!picked.length) return;
    const rule = RULES[kind];
    const current = value.filter(url => isVideoUrl(url) === (kind === 'video')).length;
    if (current + picked.length > rule.limit) { setError(`Tối đa ${rule.limit} ${rule.label}.`); return; }
    setError(''); setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of picked) {
        if (!(rule.types as readonly string[]).includes(file.type)) throw new Error(kind === 'image' ? 'Ảnh chỉ nhận JPG, PNG hoặc WebP.' : 'Video chỉ nhận MP4, WebM hoặc MOV.');
        if (file.size > rule.max * 1024 * 1024) throw new Error(`Mỗi ${rule.label} tối đa ${rule.max}MB.`);
        urls.push(await refundService.uploadEvidence(file));
      }
      onChange([...value, ...urls]);
    } catch (cause) {
      setError(cause instanceof Error && !('response' in cause) ? cause.message : getApiErrorMessage(cause, 'Tải bằng chứng thất bại.'));
    } finally {
      setUploading(false);
    }
  };

  const picker = (kind: 'image' | 'video') => (
    <label className="inline-flex">
      <input type="file" className="sr-only" accept={RULES[kind].accept} multiple={kind === 'image'} disabled={uploading}
        onChange={event => { void upload(event.target.files, kind); event.target.value = ''; }} />
      <Button size="small" loading={uploading} icon={kind === 'image' ? <ImagePlus size={14} /> : <Video size={14} />}
        onClick={event => (event.currentTarget.previousElementSibling as HTMLInputElement | null)?.click()}>
        Thêm {RULES[kind].label}
      </Button>
    </label>
  );

  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-semibold text-stone-800">Bằng chứng khi từ chối <span className="font-normal text-stone-500">(bắt buộc, tối đa 3 ảnh và 1 video)</span></span>
      <div className="flex flex-wrap items-center gap-2">
        {value.map(url => (
          <div key={url} className="relative h-14 w-14 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
            {isVideoUrl(url)
              ? <video src={url} muted preload="metadata" className="h-full w-full object-cover" aria-label="Video bằng chứng" />
              : <img src={url} alt="Ảnh bằng chứng" className="h-full w-full object-cover" />}
            <button type="button" aria-label="Xoá bằng chứng" onClick={() => onChange(value.filter(item => item !== url))}
              className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"><X size={12} /></button>
          </div>
        ))}
        {picker('image')}
        {picker('video')}
      </div>
      {error && <p role="alert" className="mb-0 mt-1 text-[12.5px] font-medium text-red-700">{error}</p>}
    </div>
  );
}
