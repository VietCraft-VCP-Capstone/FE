import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2, X, ChevronDown, ChevronUp } from 'lucide-react';
import {
  fetchProvinces,
  fetchWards,
  findByName,
  matchOsmAddress,
  osmStreet,
  removeVietnameseTones,
} from '../utils/vnAddress';

export { removeVietnameseTones };

export interface AddressOption {
  value: string;
  label: string;
}

export interface CustomSelectProps {
  label: string;
  value: string;
  options: AddressOption[];
  onChange: (value: string, label: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  loading?: boolean;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  label,
  value,
  options,
  onChange,
  placeholder = 'Chọn...',
  disabled = false,
  required = false,
  loading = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value || opt.label === value);
  const displayText = selectedOption ? selectedOption.label : (value || placeholder);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt) => {
    if (!searchQuery.trim()) return true;
    const q = removeVietnameseTones(searchQuery);
    return removeVietnameseTones(opt.label).includes(q);
  });

  return (
    <div ref={containerRef} className="relative w-full space-y-1.5">
      <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider font-jakarta flex items-center justify-between">
        <span>
          {label} {required && <span className="text-rose-500">*</span>}
        </span>
        {loading && <Loader2 size={12} className="animate-spin text-[#007700]" />}
      </label>

      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => {
          if (!disabled && !loading) {
            setIsOpen(!isOpen);
            setSearchQuery('');
          }
        }}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 bg-stone-50/80 border border-stone-200 rounded-xl text-sm transition-all cursor-pointer ${
          disabled || loading
            ? 'opacity-60 cursor-not-allowed bg-stone-100/60'
            : 'hover:border-[#007700]/60 focus:outline-none focus:ring-2 focus:ring-[#007700]/20 focus:border-[#007700]'
        } ${selectedOption ? 'text-stone-900 font-semibold' : 'text-stone-400'}`}
      >
        <span className="truncate">{displayText}</span>
        <span className="text-stone-400 shrink-0 ml-2">
          {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100">
          {options.length > 7 && (
            <div className="p-2 border-b border-stone-100 bg-stone-50/50">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Gõ để tìm kiếm..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#007700]"
                />
              </div>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto divide-y divide-stone-50">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-xs text-stone-400 text-center">Không tìm thấy kết quả</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value || opt.label === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value, opt.label);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`w-full text-left px-4 py-2.5 text-xs transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#007700]/10 text-[#007700] font-bold'
                        : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <span className="text-[#007700] text-xs">✓</span>}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export interface VietnamAddressValue {
  province: string;
  ward: string;
  specificAddress: string;
  provinceId?: string;
  wardCode?: string;
}

export interface AddressSelectorProps {
  value: Partial<VietnamAddressValue>;
  onChange: (val: VietnamAddressValue) => void;
  showQuickSearch?: boolean;
  showSpecificAddress?: boolean;
  specificAddressLabel?: string;
  specificAddressType?: 'input' | 'textarea';
  required?: boolean;
  className?: string;
}

export const AddressSelector: React.FC<AddressSelectorProps> = ({
  value,
  onChange,
  showQuickSearch = true,
  showSpecificAddress = true,
  specificAddressLabel = 'Địa chỉ chi tiết (Số nhà, tên ngõ/đường)',
  specificAddressType = 'input',
  required = true,
  className = '',
}) => {
  const [provinces, setProvinces] = useState<AddressOption[]>([]);
  const [wards, setWards] = useState<AddressOption[]>([]);

  const [selectedProvinceId, setSelectedProvinceId] = useState<string>(value.provinceId || '');
  const [selectedWardCode, setSelectedWardCode] = useState<string>(value.wardCode || '');

  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);

  // Quick search via OpenStreetMap Nominatim
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Load provinces on mount
  useEffect(() => {
    let isMounted = true;
    setLoadingProvinces(true);
    fetchProvinces()
      .then((list) => isMounted && setProvinces(list))
      .catch((err) => console.error('Failed to fetch provinces', err))
      .finally(() => isMounted && setLoadingProvinces(false));
    return () => {
      isMounted = false;
    };
  }, []);

  const loadWards = async (pId: string, targetWard?: string) => {
    if (!pId) {
      setWards([]);
      setSelectedWardCode('');
      return;
    }
    setLoadingWards(true);
    try {
      const list = await fetchWards(pId);
      setWards(list);
      const matched = list.find((w) => w.value === targetWard) || findByName(list, targetWard);
      setSelectedWardCode(matched ? matched.value : '');
    } catch (err) {
      console.error('Failed to load wards', err);
      setWards([]);
      setSelectedWardCode('');
    } finally {
      setLoadingWards(false);
    }
  };

  // Sync initial / incoming values to selected IDs. Tên tỉnh lưu từ trước sáp nhập mà không còn thì để trống cho người dùng chọn lại.
  useEffect(() => {
    if (provinces.length === 0) return;
    const target = provinces.find((p) => p.value === value.provinceId) || findByName(provinces, value.province);
    if (target && target.value !== selectedProvinceId) {
      setSelectedProvinceId(target.value);
      loadWards(target.value, value.wardCode || value.ward);
    }
  }, [provinces, value.province, value.provinceId]);

  const handleProvinceChange = (pId: string, pLabel: string) => {
    setSelectedProvinceId(pId);
    setSelectedWardCode('');
    setWards([]);

    onChange({
      ...value,
      province: pLabel,
      provinceId: pId,
      ward: '',
      wardCode: '',
      specificAddress: value.specificAddress || '',
    });

    loadWards(pId);
  };

  const handleWardChange = (wCode: string, wLabel: string) => {
    setSelectedWardCode(wCode);
    const curProv = provinces.find((p) => p.value === selectedProvinceId)?.label || value.province || '';

    onChange({
      ...value,
      province: curProv,
      provinceId: selectedProvinceId,
      ward: wLabel,
      wardCode: wCode,
      specificAddress: value.specificAddress || '',
    });
  };

  const handleSpecificAddressChange = (detail: string) => {
    const curProv = provinces.find((p) => p.value === selectedProvinceId)?.label || value.province || '';
    const curWard = wards.find((w) => w.value === selectedWardCode)?.label || value.ward || '';

    onChange({
      ...value,
      province: curProv,
      provinceId: selectedProvinceId,
      ward: curWard,
      wardCode: selectedWardCode,
      specificAddress: detail,
    });
  };

  // Nominatim quick search debounce
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          searchQuery
        )}&format=json&addressdetails=1&limit=5&countrycodes=vn`;
        const response = await fetch(url, {
          headers: { 'Accept-Language': 'vi,en-US;q=0.9,en;q=0.8' },
        });
        if (response.ok) {
          const data = await response.json();
          setSuggestions(data);
        }
      } catch (err) {
        console.error('Error fetching address suggestions:', err);
      } finally {
        setSearchLoading(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Click outside Nominatim suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSuggestionSelect = async (suggestion: any) => {
    setShowSuggestions(false);
    setSearchQuery(suggestion.display_name);
    if (!suggestion.address) return;

    try {
      const m = await matchOsmAddress(suggestion.address, provinces);
      if (!m) return;
      setSelectedProvinceId(m.province.value);
      setWards(m.wards);
      setSelectedWardCode(m.ward?.value || '');
      onChange({
        province: m.province.label,
        provinceId: m.province.value,
        ward: m.ward?.label || '',
        wardCode: m.ward?.value || '',
        specificAddress: osmStreet(suggestion.address) || value.specificAddress || '',
      });
    } catch (err) {
      console.error('Error fetching wards for suggestion', err);
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Quick Search */}
      {showQuickSearch && (
        <div className="relative" ref={searchRef}>
          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider font-jakarta mb-1.5 flex items-center gap-1.5">
            <Search size={14} className="text-[#007700]" />
            <span>Tìm nhanh địa chỉ (Tự động điền)</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true);
              }}
              placeholder="VD: Số 88 Đường Giang Cao, Xã Bát Tràng, Hà Nội..."
              className="w-full pl-10 pr-10 py-2.5 bg-stone-50/80 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#007700]/20 focus:border-[#007700] transition-all"
            />
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            {searchLoading && (
              <Loader2 className="w-4 h-4 text-[#007700] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
            )}
            {searchQuery && !searchLoading && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSuggestions([]);
                  setShowSuggestions(false);
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-stone-100">
              {suggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSuggestionSelect(item)}
                  className="w-full text-left px-4 py-2.5 hover:bg-[#007700]/5 text-xs text-stone-700 font-medium flex items-start gap-2.5 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#007700] mt-0.5 shrink-0" />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}


      {/* Selects: Province, Ward */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CustomSelect
          label="Tỉnh / Thành phố"
          value={selectedProvinceId}
          options={provinces}
          placeholder="Chọn Tỉnh / Thành phố"
          loading={loadingProvinces}
          onChange={handleProvinceChange}
          required={required}
        />

        <CustomSelect
          label="Phường / Xã / Đặc khu"
          value={selectedWardCode}
          options={wards}
          placeholder={selectedProvinceId ? 'Chọn Phường / Xã' : 'Vui lòng chọn Tỉnh/TP trước'}
          disabled={!selectedProvinceId}
          loading={loadingWards}
          onChange={handleWardChange}
          required={required}
        />
      </div>

      {/* Specific Address */}
      {showSpecificAddress && (
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider font-jakarta">
            {specificAddressLabel} {required && <span className="text-rose-500">*</span>}
          </label>
          {specificAddressType === 'textarea' ? (
            <textarea
              required={required}
              placeholder="VD: Số 88 Đường Giang Cao, Thôn 2..."
              value={value.specificAddress || ''}
              onChange={(e) => handleSpecificAddressChange(e.target.value)}
              className="w-full px-4 py-2.5 bg-stone-50/80 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#007700]/20 focus:border-[#007700] h-20 transition-all"
            />
          ) : (
            <input
              type="text"
              required={required}
              placeholder="VD: Số 88 Đường Giang Cao, Thôn 2..."
              value={value.specificAddress || ''}
              onChange={(e) => handleSpecificAddressChange(e.target.value)}
              className="w-full px-4 py-2.5 bg-stone-50/80 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#007700]/20 focus:border-[#007700] transition-all"
            />
          )}
        </div>
      )}
    </div>
  );
};

export default AddressSelector;
