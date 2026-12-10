// Đơn vị hành chính sau sáp nhập (từ 01/07/2025): 34 tỉnh/thành, không còn cấp quận/huyện.
const API = 'https://provinces.open-api.vn/api/v2';

export interface VnOption {
  value: string;
  label: string;
}

export function removeVietnameseTones(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function cleanPrefix(s: string): string {
  if (!s) return '';
  return removeVietnameseTones(s)
    .replace(/^(thanh pho|tinh|quan|huyen|thi xa|thi tran|phuong|xa|dac khu|duong)\s+/gi, '')
    .trim();
}

// Khớp theo tên đã bỏ tiền tố; chỉ chấp nhận khi có đúng 1 kết quả để không đoán sai.
export function findByName(options: VnOption[], name?: string): VnOption | undefined {
  if (!name) return undefined;
  const target = cleanPrefix(name);
  if (!target) return undefined;
  const exact = options.filter((o) => cleanPrefix(o.label) === target);
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return undefined;
  const loose = options.filter((o) => {
    const c = cleanPrefix(o.label);
    return c.length >= 3 && (c.includes(target) || target.includes(c));
  });
  return loose.length === 1 ? loose[0] : undefined;
}

let provincesCache: Promise<VnOption[]> | null = null;
const wardsCache = new Map<string, Promise<VnOption[]>>();

async function getJson(url: string): Promise<any> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function fetchProvinces(): Promise<VnOption[]> {
  if (!provincesCache) {
    provincesCache = getJson(`${API}/p/`)
      .then((data: any[]) => data.map((p) => ({ value: String(p.code), label: p.name })))
      .catch((err) => {
        provincesCache = null; // lỗi mạng thì lần sau thử lại
        throw err;
      });
  }
  return provincesCache;
}

export function fetchWards(provinceCode: string): Promise<VnOption[]> {
  let cached = wardsCache.get(provinceCode);
  if (!cached) {
    cached = getJson(`${API}/p/${provinceCode}?depth=2`)
      .then((data: any) => (data.wards || []).map((w: any) => ({ value: String(w.code), label: w.name })))
      .catch((err) => {
        wardsCache.delete(provinceCode);
        throw err;
      });
    wardsCache.set(provinceCode, cached);
  }
  return cached;
}

// Điền tỉnh + xã/phường từ kết quả Nominatim; xã/phường không khớp chắc chắn thì để trống cho người dùng chọn.
export async function matchOsmAddress(
  osmAddr: any,
  provinces: VnOption[]
): Promise<{ province: VnOption; wards: VnOption[]; ward?: VnOption } | null> {
  const province = findByName(provinces, osmAddr?.state || osmAddr?.city || osmAddr?.province);
  if (!province) return null;
  const wards = await fetchWards(province.value);
  const osmWard = osmAddr.ward || osmAddr.suburb || osmAddr.quarter || osmAddr.village || osmAddr.commune || osmAddr.neighbourhood;
  return { province, wards, ward: findByName(wards, osmWard) };
}

export function osmStreet(osmAddr: any): string {
  const detail = [osmAddr?.house_number, osmAddr?.road || osmAddr?.street].filter(Boolean).join(' ');
  return detail || osmAddr?.amenity || osmAddr?.shop || osmAddr?.office || osmAddr?.tourism || osmAddr?.building || '';
}
