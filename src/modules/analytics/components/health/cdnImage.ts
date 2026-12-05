const UPLOAD = '/image/upload/';

export function cdnThumb(url: string, width: number): string {
  if (!url.includes('res.cloudinary.com') || !url.includes(UPLOAD)) return url;
  const w = Math.min(1600, Math.ceil(width * 2));
  return url.replace(UPLOAD, `${UPLOAD}c_limit,w_${w},f_auto,q_auto/`);
}
