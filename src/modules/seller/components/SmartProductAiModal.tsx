import { useState, useEffect, useCallback, useRef } from 'react';
import { DistributionRuler } from '../../analytics/components/charts/MiniViz';
import { analyticsApi, SmartProductSuggestionResult } from '../../analytics/services/analyticsApi';
import { netFromGross } from '../../../shared/utils/commission';

export interface SmartProductAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'modal' | 'inline';
  categories?: any[];
  initialCategory?: string;
  initialTitle?: string;
  initialMaterial?: string;
  blankCost?: number;
  /** Form sản phẩm thường: giá vốn seller nhập để AI gợi ý giá (POD dùng giá phôi ở blankCost) */
  initialCost?: string;
  onCostChange?: (value: string) => void;
  /** % hoa hồng sàn cộng lên giá seller nhận → giá niêm yết. POD: lời = giá niêm yết bỏ hoa hồng − giá phôi */
  commissionPercent?: number | null;
  /** Nội dung seller (hoặc ý tưởng mùa vụ) đã điền sẵn: mục nào đã có thì mặc định không ghi đè, tên/mô tả mới còn hỏi xác nhận */
  /** Tên do kế hoạch mùa vụ gợi ý (ảnh đã khớp): giữ làm tên đầu tiên, AI thêm 4 tên nữa */
  pinnedTitle?: string;
  existingContent?: { title?: string; description?: string; tags?: string[]; price?: number };
  isPod?: boolean;
  onApplyTitle?: (title: string) => void;
  onApplyPrice?: (price: number) => void;
  onApplyMarkup?: (markup: number) => void;
  onApplyDescription?: (desc: string) => void;
  onApplyTags?: (tagNames: string[]) => void;
  onApplyMaterial?: (material: string) => void;
  onApplyAll?: (data: {
    title: string;
    price: number;
    markup?: number;
    description: string;
    tags: string[];
    categoryId?: string;
    material?: string;
  }) => void;
}

export function SmartProductAiModal({
  isOpen,
  onClose,
  mode = 'modal',
  categories = [],
  initialCategory = '',
  initialTitle = '',
  initialMaterial = '',
  blankCost = 0,
  initialCost = '',
  onCostChange,
  commissionPercent = null,
  existingContent,
  pinnedTitle,
  isPod = false,
  onApplyTitle,
  onApplyPrice,
  onApplyMarkup,
  onApplyDescription,
  onApplyTags,
  onApplyMaterial,
  onApplyAll,
}: SmartProductAiModalProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [keywordIdea, setKeywordIdea] = useState(initialTitle);
  const [material, setMaterial] = useState(initialMaterial);
  const [loading, setLoading] = useState(false);
  const [pricing, setPricing] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [data, setData] = useState<SmartProductSuggestionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // User selections inside modal
  const [chosenTitle, setChosenTitle] = useState('');
  const [chosenPrice, setChosenPrice] = useState<number>(0);
  // Seller tự chọn mức giá: không bắt buộc lấy giá AI đề xuất
  const [priceChoice, setPriceChoice] = useState<'rec' | 'p25' | 'p50' | 'p75' | 'custom'>('rec');
  const [customPrice, setCustomPrice] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [appliedField, setAppliedField] = useState<string | null>(null);
  // Mô tả cho sửa ngay trong modal
  const [descDraft, setDescDraft] = useState('');
  const [loadingStep, setLoadingStep] = useState(0);
  const [costInput, setCostInput] = useState(initialCost.replace(/\D/g, ''));
  const unitCost = isPod ? blankCost : Number(costInput) || 0;
  // Giá vốn của lần gợi ý gần nhất: gõ giá vốn mới thì phải bấm "Gợi ý giá" mới hiện giá, không hiện số cũ
  const [pricedCost, setPricedCost] = useState<number | null>(null);
  // Không nhập giá vốn vẫn gợi ý theo thị trường
  const needsCost = !isPod && unitCost !== pricedCost;
  // Chất liệu của lần tính giá gần nhất: giá phụ thuộc chất liệu nên hàng thường bắt buộc có chất liệu mới hiện giá
  const [pricedMaterial, setPricedMaterial] = useState('');
  // Hàng thường chưa nhập chất liệu thì chưa gợi ý (chất liệu quyết định giá)
  const [materialAsk, setMaterialAsk] = useState(false);
  const needsMaterial = !isPod && (!material.trim() || material.trim().toLowerCase() !== pricedMaterial.toLowerCase());
  const costBased = data?.pricing_insight?.cost_analysis?.verdict === 'loss';
  // Hộp xác nhận khi "Áp dụng tất cả" sẽ thay tên/mô tả seller đã viết
  const [overwriteAsk, setOverwriteAsk] = useState(false);
  // Mô tả viết ở bước cuối, sau khi seller đã chốt tên, giá, thẻ, chất liệu
  const [descLoading, setDescLoading] = useState(false);
  const [descError, setDescError] = useState<string | null>(null);

  const markApplied = (field: string) => {
    setAppliedField(field);
    setTimeout(() => setAppliedField(null), 2200);
  };

  // Huỷ lượt gọi trước khi gọi lượt mới: đổi danh mục nhanh thì phản hồi cũ về sau không được đè kết quả mới
  const inflightRef = useRef<AbortController | null>(null);

  const priceRef = useRef<AbortController | null>(null);

  /** Đổi giá vốn: chỉ tính lại giá, giữ nguyên tên, mô tả, thẻ seller đang chọn. */
  const refreshPrice = useCallback(async () => {
    if (!data) return;
    priceRef.current?.abort();
    const controller = new AbortController();
    priceRef.current = controller;
    setPricing(true);
    setPriceError(null);
    try {
      const matchedCat = categories.find(c => c._id === selectedCategory || c.name === selectedCategory);
      const result = await analyticsApi.getSmartProductSuggestion({
        category_id: selectedCategory,
        category_name: matchedCat?.name || selectedCategory,
        keywords: keywordIdea.trim(),
        material: material.trim(),
        blank_cost: unitCost,
        product_type: isPod ? 'pod' : 'general',
        commission_percent: commissionPercent ?? undefined,
        pricing_only: true,
      }, controller.signal);
      if (result?.pricing_insight) {
        setData(prev => (prev ? { ...prev, pricing_insight: result.pricing_insight } : result));
        setPricedCost(unitCost);
        setPricedMaterial(material.trim());
        setChosenPrice(result.pricing_insight.recommended_price);
        setPriceChoice('rec');
        setCustomPrice('');
      }
    } catch (err: any) {
      if (controller.signal.aborted) return;
      console.error('Failed to refresh AI price:', err);
      setPriceError('Chưa tính được giá, vui lòng thử lại.');
    } finally {
      if (priceRef.current === controller) setPricing(false);
    }
  }, [data, unitCost, selectedCategory, keywordIdea, material, commissionPercent, isPod, categories]);

  const fetchSuggestion = useCallback(async (overrides?: { catId?: string; kw?: string; mat?: string }) => {
    inflightRef.current?.abort();
    if (!isPod && !(overrides?.mat !== undefined ? overrides.mat : material).trim()) {
      setLoading(false);
      setData(null);
      setMaterialAsk(true);
      return;
    }
    setMaterialAsk(false);
    const controller = new AbortController();
    inflightRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const catToUse = overrides?.catId !== undefined ? overrides.catId : selectedCategory;
      const kwToUse = overrides?.kw !== undefined ? overrides.kw : keywordIdea;
      const matToUse = overrides?.mat !== undefined ? overrides.mat : material;

      // Find category name if categoryId was given
      const matchedCat = categories.find(c => c._id === catToUse || c.name === catToUse);
      const catName = matchedCat?.name || catToUse;

      const result = await analyticsApi.getSmartProductSuggestion({
        category_id: catToUse,
        category_name: catName,
        keywords: kwToUse.trim(),
        material: matToUse.trim(),
        blank_cost: unitCost,
        product_type: isPod ? 'pod' : 'general',
        commission_percent: commissionPercent ?? undefined,
        skip_description: true,
      }, controller.signal);

      if (result) {
        const pinned = pinnedTitle?.trim();
        if (pinned) {
          result.suggested_titles = [pinned, ...(result.suggested_titles || []).filter((t: string) => t.trim().toLowerCase() !== pinned.toLowerCase()).slice(0, 4)];
        }
        setData(result);
        setPricedCost(unitCost);
        setPricedMaterial((matToUse || result.detected_material || '').trim());
        if (result.suggested_titles?.length > 0) {
          setChosenTitle(result.suggested_titles[0]);
        }
        if (result.pricing_insight) {
          setChosenPrice(result.pricing_insight.recommended_price);
          setPriceChoice('rec');
          setCustomPrice('');
        }
        if (result.suggested_tags) {
          // Chọn sẵn mọi thẻ AI gợi ý (đã lọc đúng sản phẩm, từ khóa hot và thẻ trong kho xếp trước) — seller bấm để bỏ bớt
          setSelectedTags(result.suggested_tags);
        }

        // Tự động nhận diện và khớp danh mục nếu người bán chưa chọn
        if (!catToUse) {
          const autoCat = categories.find(c =>
            c._id === result.category?.resolved_id ||
            c.name?.toLowerCase() === (result.category_detected || result.category?.resolved_name || '').toLowerCase()
          );
          if (autoCat) {
            setSelectedCategory(autoCat._id || autoCat.id);
          }
        }

        // Tự động điền chất liệu nếu người bán để trống nhưng AI đã nhận diện được từ tiêu đề
        if (!matToUse && result.detected_material) {
          setMaterial(result.detected_material);
        }

        // Mô tả để sau: chờ seller chốt tên, giá, thẻ rồi bấm "Viết mô tả"
        setDescDraft('');
        setDescError(null);
      }
    } catch (err: any) {
      if (controller.signal.aborted) return;
      console.error('Failed to fetch AI product suggestion:', err);
      setError('Chưa lấy được gợi ý, vui lòng thử lại.');
    } finally {
      if (inflightRef.current === controller) setLoading(false);
    }
  }, [selectedCategory, keywordIdea, material, unitCost, commissionPercent, isPod, categories]);

  useEffect(() => {
    if (isOpen) {
      // Giữ nguyên tên seller gõ: AI tự làm sạch (input_analysis.clean_title), cắt ở đây làm mất "in hình mèo", "size M"...
      const coreTopic = initialTitle.trim();
      setSelectedCategory(initialCategory);
      setKeywordIdea(coreTopic);
      setMaterial(initialMaterial);
      // Chưa có tên (≥ 2 từ) thì chờ seller bấm "Gợi ý": gọi sớm tốn lượt Gemini mà kết quả kém
      if (coreTopic.split(/\s+/).filter(Boolean).length >= 2) {
        fetchSuggestion({ catId: initialCategory, kw: coreTopic, mat: initialMaterial });
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (!loading) { setLoadingStep(0); return; }
    const t = setInterval(() => setLoadingStep(s => s + 1), 4000);
    return () => clearInterval(t);
  }, [loading]);

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleApplySingleTitle = (title: string) => {
    setChosenTitle(title);
    onApplyTitle?.(title);
    markApplied('title');
  };

  const selectPrice = (choice: 'rec' | 'p25' | 'p50' | 'p75' | 'custom', value: number) => {
    setPriceChoice(choice);
    setChosenPrice(value);
  };

  /** Số seller thật sự nhận ở giá niêm yết `listPrice` (đã bỏ hoa hồng sàn, chưa trừ giá phôi). */
  const netFor = (listPrice: number) => netFromGross(listPrice, Number(commissionPercent) || 0);

  /** Tiền lời của seller ở giá niêm yết `listPrice`: bỏ hoa hồng sàn rồi trừ giá phôi. */
  const markupFor = (listPrice: number) => Math.max(0, netFor(listPrice) - blankCost);

  const effectivePrice = priceChoice === 'custom'
    ? (Number(customPrice) || 0)
    : (chosenPrice || data?.pricing_insight?.recommended_price || 0);
  const effectiveMarkup = isPod && effectivePrice > 0 && blankCost > 0
    ? markupFor(effectivePrice)
    : 0;

  const handleApplySinglePrice = () => {
    if (effectivePrice > 0 && onApplyPrice) {
      onApplyPrice(effectivePrice);
      markApplied('price');
    }
  };

  const handleApplySingleMarkup = () => {
    if (effectivePrice > 0 && onApplyMarkup) {
      onApplyMarkup(effectiveMarkup);
      markApplied('markup');
    }
  };

  /** Viết mô tả từ những gì seller đã chốt: tên đang chọn, chất liệu, danh mục, thẻ đã chọn. */
  const writeDescription = async () => {
    const title = chosenTitle || data?.suggested_titles?.[0] || keywordIdea.trim();
    if (!title) return;
    setDescLoading(true);
    setDescError(null);
    try {
      const matchedCat = categories.find(c => c._id === selectedCategory || c.name === selectedCategory);
      const result = await analyticsApi.getSmartProductSuggestion({
        category_id: selectedCategory,
        category_name: matchedCat?.name || selectedCategory,
        keywords: title,
        material: material.trim(),
        product_type: isPod ? 'pod' : 'general',
        description_only: true,
        extra_attributes: selectedTags.length ? `Thẻ tìm kiếm đã chọn: ${selectedTags.join(', ')}` : undefined,
      });
      if (result?.seo_description) setDescDraft(result.seo_description);
      else setDescError('Chưa viết được mô tả, vui lòng thử lại.');
    } catch (err) {
      console.error('Failed to write AI description:', err);
      setDescError('Chưa viết được mô tả, vui lòng thử lại.');
    } finally {
      setDescLoading(false);
    }
  };

  const handleApplySingleDescription = () => {
    const desc = descDraft;
    if (desc && onApplyDescription) {
      onApplyDescription(desc);
      markApplied('desc');
    }
  };

  const sameTag = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const toggleTag = (tag: string) =>
    setSelectedTags(prev => prev.some(t => sameTag(t, tag)) ? prev.filter(t => !sameTag(t, tag)) : [...prev, tag]);
  const addCustomTag = () => {
    const tag = customTagInput.replace(/#/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 20);
    if (tag && !selectedTags.some(t => sameTag(t, tag))) setSelectedTags(prev => [...prev, tag]);
    setCustomTagInput('');
  };

  // Chỉ áp dụng đúng những thẻ seller đang chọn (trước đây không chọn gì thì đẩy hết mọi thẻ vào form)
  const handleApplySingleTags = () => {
    if (selectedTags.length > 0 && onApplyTags) {
      onApplyTags(selectedTags);
      markApplied('tags');
    }
  };

  const handleApplyAllChanges = (confirmed = false) => {
    const finalPrice = !needsCost && !needsMaterial ? effectivePrice : 0;
    const finalMarkup = effectiveMarkup;
    const finalTitle = chosenTitle || (data?.suggested_titles?.[0] ?? '');
    const finalDesc = descDraft;
    const finalTags = selectedTags;
    const finalMaterial = material.trim();
    const finalCatId = selectedCategory || categories.find(c =>
      c.name?.toLowerCase() === (data?.category_detected || data?.category?.resolved_name || '').toLowerCase()
    )?._id;

    // Ghi đè nội dung seller đã viết thì hỏi trước (chỉ khi nơi gọi cho biết nội dung hiện có)
    const titleChanged = !!existingContent?.title?.trim() && !!finalTitle && finalTitle !== existingContent.title.trim();
    const descChanged = !!existingContent?.description?.trim() && !!finalDesc && finalDesc !== existingContent.description.trim();
    if (!confirmed && (titleChanged || descChanged)) {
      setOverwriteAsk(true);
      return;
    }
    setOverwriteAsk(false);

    if (onApplyAll) {
      onApplyAll({
        title: finalTitle,
        price: finalPrice,
        markup: finalMarkup,
        description: finalDesc,
        tags: finalTags,
        categoryId: finalCatId || undefined,
        material: finalMaterial || undefined,
      });
    } else {
      if (onApplyTitle && finalTitle) onApplyTitle(finalTitle);
      if (onApplyPrice && finalPrice > 0) onApplyPrice(finalPrice);
      if (onApplyMarkup && finalPrice > 0) onApplyMarkup(finalMarkup);
      if (onApplyDescription && finalDesc) onApplyDescription(finalDesc);
      if (onApplyTags && finalTags.length > 0) onApplyTags(finalTags);
      if (onApplyMaterial && finalMaterial) onApplyMaterial(finalMaterial);
    }
    onClose();
  };

  if (!isOpen) return null;

  const cardContent = (
    <div className={`bg-white overflow-hidden flex flex-col font-sans ${
      mode === 'inline'
        ? 'rounded-2xl border-2 border-emerald-500/40 shadow-sm w-full animate-fade-in'
        : 'rounded-3xl max-w-3xl w-full shadow-2xl border border-stone-200 max-h-[92vh] my-auto'
    }`}>
      {/* Header */}
      <div className="bg-emerald-800 p-4 sm:p-5 text-white relative">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black tracking-tight text-white">
                Gợi ý đăng sản phẩm
              </h3>
            </div>
            <p className="text-[11px] text-emerald-100 font-medium mt-0.5">
              Tên sản phẩm, giá bán, thẻ tìm kiếm và mô tả
            </p>
          </div>

          <button
            onClick={onClose}
            title={mode === 'inline' ? 'Thu gọn' : 'Đóng'}
            className="w-8 h-8 flex items-center justify-center text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer text-base font-bold"
          >
            ✕
          </button>
        </div>

          {/* Quick Search & Filter Toolbar */}
          <div className="mt-4 pt-3.5 border-t border-white/15 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-4">
              <input
                type="text"
                placeholder="Tên sản phẩm (VD: Bình hoa gốm men rạn)"
                value={keywordIdea}
                onChange={e => setKeywordIdea(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchSuggestion()}
                className="w-full px-3 py-2 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl text-xs text-white placeholder:text-emerald-200/70 focus:outline-none focus:bg-white focus:text-stone-900 focus:placeholder:text-stone-400 transition"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={selectedCategory}
                onChange={e => {
                  const val = e.target.value;
                  setSelectedCategory(val);
                  fetchSuggestion({ catId: val });
                }}
                className="w-full px-3 py-2 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl text-xs text-white focus:outline-none focus:bg-white focus:text-stone-900 transition cursor-pointer"
              >
                <option value="" className="text-stone-900">— Mọi ngành hàng —</option>
                {categories.map((c: any) => (
                  <option key={c._id || c.id} value={c._id || c.id} className="text-stone-900">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                placeholder={isPod ? 'Chất liệu (VD: Gốm, Tre, Lụa tơ tằm...)' : 'Chất liệu * (bắt buộc để có giá)'}
                value={material}
                onChange={e => setMaterial(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchSuggestion()}
                className="w-full px-3 py-2 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl text-xs text-white placeholder:text-emerald-200/70 focus:outline-none focus:bg-white focus:text-stone-900 focus:placeholder:text-stone-400 transition"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => fetchSuggestion()}
                disabled={loading}
                className="w-full py-2 px-2 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold rounded-xl text-xs transition flex items-center justify-center shadow-sm active:scale-95 disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'Đang tải...' : 'Gợi ý lại'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal/Inline Body */}
        <div className={`overflow-y-auto p-4 sm:p-5 space-y-5 bg-stone-50/50 ${
          mode === 'inline' ? 'max-h-[460px]' : 'flex-1'
        }`}>
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <h4 className="text-sm font-bold text-stone-800">
                {['Đang tìm sản phẩm tương tự và giá thị trường...', 'Đang viết tên và mô tả...', 'Sắp xong, đang lọc thẻ phù hợp...'][Math.min(loadingStep, 2)]}
              </h4>
            </div>
          ) : materialAsk ? (
            <div className="py-14 text-center space-y-2">
              <h4 className="text-sm font-bold text-stone-800">Nhập chất liệu trước khi gợi ý</h4>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Chất liệu khác nhau thì giá khác nhau (cotton, lụa, len…). Điền ô "Chất liệu" ở trên rồi bấm "Gợi ý lại" để AI tính giá và gợi ý tên, thẻ cho đúng.
              </p>
            </div>
          ) : error ? (
            <div className="p-6 text-center bg-rose-50 border border-rose-200 rounded-2xl space-y-2">
              <p className="text-xs font-bold text-rose-700">{error}</p>
              <button
                type="button"
                onClick={() => fetchSuggestion()}
                className="text-xs font-bold text-rose-600 underline hover:text-rose-800"
              >
                Bấm để thử lại
              </button>
            </div>
          ) : data ? (
            <>
              {data.ai_engine_status?.notice && (
                <p className="p-3 rounded-2xl border bg-amber-50/70 border-amber-200/80 text-[11px] text-amber-900">
                  {data.ai_engine_status.notice}
                </p>
              )}

              {/* Tên sản phẩm sau khi làm gọn — kết quả lọc tiêu đề seller nhập */}
              {data.input_analysis && data.input_analysis.clean_title && (
                <div className="p-3.5 bg-white border border-stone-200 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10.5px] font-black text-stone-700 uppercase tracking-wider">Tên sản phẩm của bạn</span>
                    {data.input_analysis.clean_title !== keywordIdea.trim() && (
                      <button
                        type="button"
                        onClick={() => setKeywordIdea(data.input_analysis!.clean_title)}
                        className="text-[10.5px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Dùng tên này
                      </button>
                    )}
                  </div>
                  <p className="font-bold text-stone-900">{data.input_analysis.clean_title}</p>
                  {Object.keys(data.input_analysis.attributes || {}).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(data.input_analysis.attributes).map(([k, v]) => (
                        <span key={k} className="px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-[10.5px] text-stone-700">
                          {k}: <strong className="text-stone-900">{v}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                  {data.input_analysis.issues?.length > 0 && (
                    <ul className="space-y-0.5">
                      {data.input_analysis.issues.map((it, i) => (
                        <li key={i} className="text-[10.5px] text-amber-800 leading-snug">{it}</li>
                      ))}
                    </ul>
                  )}
                  {!!data.content?.missing_info?.length && (
                    <p className="text-[10.5px] text-stone-600 leading-snug">
                      Bổ sung để mô tả tốt hơn: <strong className="text-stone-800">{data.content.missing_info.join(', ')}</strong>
                    </p>
                  )}
                </div>
              )}

              {/* Category Confirmation Alert if needed */}
              {data.category?.needs_confirmation && data.category?.resolved_name && (
                <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-xs flex items-center justify-between gap-3 text-amber-950">
                  <div className="space-y-0.5">
                    <p className="font-bold text-[11px]">
                      Danh mục phù hợp: <span className="underline font-extrabold">{data.category.resolved_name}</span>
                    </p>
                  </div>
                  {data.category.resolved_id && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(data.category!.resolved_id!);
                      }}
                      className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold rounded-lg text-xs shrink-0 cursor-pointer transition shadow-xs"
                    >
                      Xác nhận
                    </button>
                  )}
                </div>
              )}

              {/* SECTION 2: Tên sản phẩm */}
              <div className="bg-white p-4.5 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-stone-900 uppercase tracking-wider">
                    Tên sản phẩm
                  </h4>
                </div>

                <div className="space-y-2">
                  {data.suggested_titles?.map((titleOption, idx) => {
                    const isSelected = chosenTitle === titleOption;
                    return (
                      <div
                        key={idx}
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onClick={() => setChosenTitle(titleOption)}
                        onKeyDown={e => {
                          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setChosenTitle(titleOption);
                          }
                        }}
                        className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                          isSelected
                            ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                            : 'bg-stone-50/50 border-stone-200 hover:bg-stone-50 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                            isSelected ? 'border-emerald-600 bg-white' : 'border-stone-300 bg-white'
                          }`}>
                            {isSelected && <div className="w-2 h-2 rounded-full bg-emerald-600" />}
                          </div>
                          <span title={titleOption} className={`text-xs font-bold line-clamp-2 break-words ${isSelected ? 'text-emerald-950 font-extrabold' : 'text-stone-800'}`}>
                            {titleOption}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(titleOption, `title_${idx}`);
                            }}
                            className="px-2 py-1 text-[11px] font-medium text-stone-500 hover:text-stone-800 hover:bg-stone-200/50 rounded-lg transition cursor-pointer"
                            title="Sao chép tiêu đề"
                          >
                            <span>{copiedField === `title_${idx}` ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApplySingleTitle(titleOption);
                            }}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                            }`}
                          >
                            {isSelected && appliedField === 'title' ? 'Đã dùng' : 'Dùng tên này'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 3: Giá bán — hàng thường cần chất liệu mới tính giá (chất liệu khác thì giá khác) */}
              {data.pricing_insight && needsMaterial && (
                <div className="bg-white p-4.5 rounded-2xl border border-amber-200 shadow-xs space-y-1.5">
                  <h4 className="text-xs font-black text-stone-900 uppercase tracking-wider">Giá bán</h4>
                  <p className="text-xs font-semibold text-amber-800">
                    {material.trim()
                      ? 'Bạn vừa đổi chất liệu: bấm "Gợi ý lại" để tính lại giá theo chất liệu này.'
                      : 'Nhập chất liệu ở ô phía trên rồi bấm "Gợi ý lại" để có giá. Chất liệu khác nhau thì giá khác nhau.'}
                  </p>
                </div>
              )}
              {data.pricing_insight && !needsMaterial && (
                <div className="bg-white p-4.5 rounded-2xl border border-stone-200/80 shadow-xs space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-stone-900 uppercase tracking-wider">
                      Giá bán
                    </h4>
                  </div>

                  {!isPod && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={costInput ? Number(costInput).toLocaleString('vi-VN') : ''}
                        aria-label="Giá vốn"
                        placeholder="Giá vốn / sản phẩm (đ), không bắt buộc"
                        onChange={e => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                          setCostInput(digits);
                          onCostChange?.(digits);
                        }}
                        onKeyDown={e => { if (e.key === 'Enter') refreshPrice(); }}
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-emerald-400"
                      />
                      <button
                        type="button"
                        onClick={() => refreshPrice()}
                        disabled={loading || pricing}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {pricing ? 'Đang tính...' : needsCost ? 'Gợi ý giá' : 'Cập nhật'}
                      </button>
                    </div>
                  )}

                  {priceError && <p className="text-[11px] font-semibold text-rose-700">{priceError}</p>}
                  {needsCost ? null : data.pricing_insight.recommended_price <= 0 || data.pricing_insight.method === 'none' ? (
                    <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl text-center space-y-1.5">
                      <p className="text-xs font-bold text-stone-700">
                        Chưa tìm thấy đủ sản phẩm tương tự để gợi ý giá
                      </p>
                      <p className="text-[11px] text-stone-500 max-w-lg mx-auto">
                        Bạn thử ghi tên sản phẩm rõ hơn (loại, chất liệu, thương hiệu) rồi bấm "Gợi ý lại".
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* Thẻ Giá Đề Xuất */}
                        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2 flex flex-col justify-between">
                          <div className="space-y-1">
                            <span className="text-[10px] uppercase font-black text-emerald-800 tracking-wider">
                              {priceChoice !== 'rec' ? 'Giá bạn chọn' : costBased ? 'Giá theo giá vốn' : 'Giá gợi ý'}
                            </span>
                            <div className="text-xl font-black text-emerald-700">
                              {effectivePrice.toLocaleString('vi-VN')}đ
                            </div>
                          </div>
                          {onApplyPrice && (
                            <button
                              type="button"
                              onClick={handleApplySinglePrice}
                              disabled={effectivePrice <= 0}
                              className="w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold shadow-xs transition flex items-center justify-center cursor-pointer active:scale-95 disabled:opacity-50"
                            >
                              <span>{appliedField === 'price' ? 'Đã áp dụng' : costBased && priceChoice === 'rec' ? 'Áp dụng giá theo giá vốn' : 'Áp dụng giá này'}</span>
                            </button>
                          )}
                        </div>

                        {/* Thẻ Khoảng Giá Thị Trường */}
                        <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-2xl space-y-1">
                          <span className="text-[10px] uppercase font-black text-stone-500 tracking-wider">
                            {['comparables', 'internal_similar', 'category_market'].includes(data.pricing_insight.method || '')
                              ? 'Đa số đang bán'
                              : 'Khoảng giá theo giá vốn'}
                          </span>
                          <div className="text-sm font-black text-stone-800">
                            {data.pricing_insight.price_range.low.toLocaleString('vi-VN')}đ — {data.pricing_insight.price_range.high.toLocaleString('vi-VN')}đ
                          </div>
                          {['comparables', 'internal_similar', 'category_market'].includes(data.pricing_insight.method || '') && (
                            <p className="text-[10px] text-stone-500">Mức giữa: {data.pricing_insight.price_range.median.toLocaleString('vi-VN')}đ</p>
                          )}
                        </div>

                        {/* Thẻ Lợi Nhuận Markup (POD) / Số tiền bạn nhận sau phí sàn (hàng thường) */}
                        {(isPod || commissionPercent !== null) && (
                        <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2 flex flex-col justify-between">
                          <div className="space-y-1">
                            <span className="text-[10px] uppercase font-black text-amber-800 tracking-wider">
                              {isPod ? 'Tiền lời mỗi sản phẩm' : 'Bạn nhận sau phí sàn'}
                            </span>
                            <div className="text-xl font-black text-amber-700">
                              {isPod
                                ? `${effectiveMarkup.toLocaleString('vi-VN')}đ`
                                : `${netFor(effectivePrice).toLocaleString('vi-VN')}đ`}
                            </div>
                            {isPod && blankCost > 0 && (
                              <p className="text-[10px] text-amber-800/80 font-medium">
                                Giá phôi {blankCost.toLocaleString('vi-VN')}đ{commissionPercent ? `, đã trừ phí sàn ${commissionPercent}%` : ''}
                              </p>
                            )}
                          </div>
                          {isPod && onApplyMarkup && (
                            <button
                              type="button"
                              onClick={handleApplySingleMarkup}
                              className="w-full py-1.5 px-2 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold rounded-xl text-[11px] shadow-xs transition flex items-center justify-center cursor-pointer active:scale-95"
                            >
                              <span>{appliedField === 'markup' ? 'Đã áp dụng' : 'Áp dụng tiền lời này'}</span>
                            </button>
                          )}
                        </div>
                        )}
                      </div>

                      {/* Đối chiếu giá vốn với thị trường */}
                      {(() => {
                        const ca = !isPod ? data.pricing_insight.cost_analysis : null;
                        if (!ca || ca.verdict === 'no_market') return null;
                        const bad = ca.verdict === 'loss' || ca.verdict === 'uncompetitive';
                        return (
                          <div className={`p-3.5 rounded-2xl border space-y-1.5 ${bad ? 'bg-rose-50 border-rose-200' : ca.verdict === 'ok' ? 'bg-emerald-50/60 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                            <span className="text-[10.5px] font-black text-stone-700 uppercase tracking-wider block">Theo giá vốn của bạn</span>
                            <p className={`text-[11px] font-semibold ${bad ? 'text-rose-700' : 'text-stone-700'}`}>{ca.verdict_text}</p>
                          </div>
                        );
                      })()}

                      {/* CHỌN MỨC GIÁ MONG MUỐN */}
                      {(() => {
                        const pi = data.pricing_insight;
                        const median = pi.price_range.median || pi.recommended_price;
                        const ca = !isPod ? pi.cost_analysis : null;
                        const profitSub = (k: 'low' | 'rec' | 'high') =>
                          ca ? `Lãi ${ca.tiers[k].profit_vnd.toLocaleString('vi-VN')}đ (${Math.round(ca.tiers[k].margin_pct)}%)` : '';
                        const demandSub = pi.demand_signal?.direction === 'up' ? 'Đang được tìm nhiều' : pi.demand_signal?.direction === 'down' ? 'Đang ít người tìm' : '';
                        const options: { key: 'p25' | 'rec' | 'p50' | 'p75'; label: string; sub: string; value: number }[] = [
                          { key: 'p25', label: 'Giá thấp', sub: profitSub('low'), value: pi.price_range.low },
                          { key: 'rec', label: costBased ? 'Theo giá vốn' : 'Gợi ý', sub: [demandSub, profitSub('rec')].filter(Boolean).join(' · '), value: pi.recommended_price },
                          ...(median !== pi.recommended_price ? [{ key: 'p50' as const, label: 'Giá giữa', sub: '', value: median }] : []),
                          { key: 'p75', label: 'Giá cao', sub: profitSub('high'), value: pi.price_range.high },
                        ];
                        // Dữ liệu ít thì nhiều mốc trùng giá: chỉ hiện mức khác nhau, luôn giữ "Gợi ý".
                        const distinct = options.filter((o, i) => o.key === 'rec'
                          || (o.value !== pi.recommended_price && options.findIndex(x => x.value === o.value) === i));
                        const shown = priceChoice === 'custom' ? (Number(customPrice) || 0) : chosenPrice;
                        // Lỗ khi số seller nhận (đã trừ phí sàn) không đủ trả giá phôi
                        const warn = shown > 0 && unitCost > 0 && netFor(shown) <= unitCost
                          ? 'Sau khi trừ phí sàn, giá này không đủ trả giá phôi, bạn sẽ bán lỗ.'
                          : shown > 0 && shown < pi.price_range.low
                            ? 'Rẻ hơn hầu hết sản phẩm tương tự.'
                          : shown > pi.price_range.high
                              ? 'Đắt hơn hầu hết sản phẩm tương tự.'
                              : '';
                        return (
                          <div className="p-3.5 bg-white border border-stone-200 rounded-2xl space-y-2.5">
                            <span className="text-[10.5px] font-black text-stone-700 uppercase tracking-wider block">
                              Chọn mức giá bạn muốn
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-none sm:grid-flow-col sm:auto-cols-fr gap-2">
                              {distinct.map(o => (
                                <button
                                  key={o.key}
                                  type="button"
                                  onClick={() => selectPrice(o.key, o.value)}
                                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${priceChoice === o.key ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : 'border-stone-200 hover:border-emerald-300'}`}
                                >
                                  <span className="text-[10px] font-black text-stone-600 uppercase block">{o.label}</span>
                                  <span className="text-sm font-black text-stone-900 block">{o.value.toLocaleString('vi-VN')}đ</span>
                                  {o.sub && <span className="text-[9.5px] text-stone-500 block">{o.sub}</span>}
                                </button>
                              ))}
                              <div className={`p-2 rounded-xl border ${priceChoice === 'custom' ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : 'border-stone-200'}`}>
                                <span className="text-[10px] font-black text-stone-600 uppercase block">Tự nhập</span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="VD: 120.000"
                                  value={customPrice ? Number(customPrice).toLocaleString('vi-VN') : ''}
                                  onChange={e => {
                                    const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
                                    setCustomPrice(raw);
                                    selectPrice('custom', Number(raw) || 0);
                                  }}
                                  className="w-full mt-0.5 text-sm font-black text-stone-900 bg-transparent outline-none border-b border-stone-300 focus:border-emerald-500"
                                />
                                <span className="text-[9.5px] text-stone-500 block">đồng</span>
                              </div>
                            </div>
                            {warn && <p className="text-[11px] font-semibold text-amber-700">{warn}</p>}
                            {(() => {
                              const pts = pi.price_points || [];
                              if (pts.length < 3 || shown <= 0) return null;
                              const n = pts.length;
                              const cheaper = pts.filter(p => p < shown).length;
                              const pricier = pts.filter(p => p > shown).length;
                              // Đếm số sản phẩm, không dùng %: chỉ vài sản phẩm thì "đắt hơn 100%" dễ hiểu nhầm
                              const sentence = cheaper === n
                                ? `Giá bạn chọn cao hơn tất cả ${n} sản phẩm tham khảo.`
                                : pricier === n
                                  ? `Giá bạn chọn thấp hơn tất cả ${n} sản phẩm tham khảo.`
                                  : pricier >= cheaper
                                    ? `Giá bạn chọn rẻ hơn ${pricier}/${n} sản phẩm tham khảo.`
                                    : `Giá bạn chọn đắt hơn ${cheaper}/${n} sản phẩm tham khảo.`;
                              // Vùng tô = giá phổ biến của chính các sản phẩm tham khảo (khoảng 25%–75%)
                              const at = (q: number) => pts[Math.min(n - 1, Math.round(q * (n - 1)))];
                              const bandLow = at(0.25);
                              const bandHigh = at(0.75);
                              return (
                                <div className="pt-1">
                                  <span className="text-[10.5px] font-black text-stone-700 uppercase tracking-wider block">Vị trí giá so với thị trường</span>
                                  <DistributionRuler
                                    min={Math.min(pts[0], shown, pi.recommended_price)}
                                    max={Math.max(pts[n - 1], shown, pi.recommended_price)}
                                    bandLow={bandLow}
                                    bandHigh={bandHigh}
                                    ticks={[
                                      ...(shown !== pi.recommended_price ? [{ at: pi.recommended_price, label: 'Gợi ý', tone: 'muted' as const }] : []),
                                      { at: shown, label: 'Giá của bạn', mine: true },
                                    ]}
                                  />
                                  <p className="text-[11px] text-stone-600 -mt-4">{sentence} Vùng tô đậm là khoảng giá phổ biến của các sản phẩm này.</p>
                                </div>
                              );
                            })()}
                          </div>
                        );
                      })()}

                      {/* Đối thủ đang bán trên VietCraft: tách riêng khỏi giá Tiki/Etsy để seller thấy mặt bằng trong sàn */}
                      {(() => {
                        const own = (data.pricing_insight.comparables || [])
                          .filter(c => c.source?.toLowerCase().includes('vietcraft') && c.price > 0)
                          .map(c => c.price).sort((a, b) => a - b);
                        if (own.length < 2) return null;
                        const mid = own[Math.floor(own.length / 2)];
                        return (
                          <div className="p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-0.5">
                            <span className="text-[10.5px] font-black text-stone-700 uppercase tracking-wider block">Đối thủ trên VietCraft</span>
                            <p className="text-[11px] text-stone-700">
                              {own.length} sản phẩm cùng loại đang bán: {own[0].toLocaleString('vi-VN')}đ — {own[own.length - 1].toLocaleString('vi-VN')}đ, mức giữa {mid.toLocaleString('vi-VN')}đ.
                            </p>
                          </div>
                        );
                      })()}

                      {/* Sản phẩm tương tự đang bán */}
                        {data.pricing_insight.comparables && data.pricing_insight.comparables.length > 0 && (
                          <div className="p-3.5 bg-stone-50/80 border border-stone-200 rounded-2xl space-y-2">
                            <span className="text-[10.5px] font-black text-stone-700 uppercase tracking-wider block">
                              {data.pricing_insight.method === 'category_market' ? 'Sản phẩm cùng danh mục dùng để tính giá' : 'Sản phẩm tương tự đang bán'}
                            </span>

                            <div className="space-y-1.5">
                              {data.pricing_insight.comparables.map((item, cIdx) => (
                                <div
                                  key={cIdx}
                                  className="flex items-center justify-between gap-3 p-2 bg-white rounded-xl border border-stone-200 text-xs shadow-2xs hover:border-emerald-200 transition"
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <div className="min-w-0">
                                      {item.url && /^(https?:\/\/|\/(?!\/))/.test(item.url) ? (
                                        <a
                                          href={item.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="Mở sản phẩm trong tab mới"
                                          className="font-semibold text-stone-800 truncate text-[11px] block hover:text-emerald-700 hover:underline"
                                        >
                                          {item.title}
                                        </a>
                                      ) : (
                                        <span className="font-semibold text-stone-800 truncate text-[11px] block">
                                          {item.title}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="font-black text-emerald-700 text-xs bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                                      {item.price.toLocaleString('vi-VN')}đ
                                    </span>
                                    <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${
                                      item.source?.toLowerCase().includes('vietcraft')
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : 'bg-sky-50 text-sky-800 border-sky-200'
                                    }`}>
                                      {(() => {
                                        const s = item.source?.toLowerCase() || '';
                                        return s.includes('vietcraft') ? 'VietCraft' : s.includes('tiki') ? 'Tiki' : s.includes('etsy') ? 'Etsy' : 'Sàn khác';
                                      })()}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                    </>
                  )}
                </div>
              )}

              {/* SECTION 4: Mô tả (chỉ form POD; form sản phẩm thường viết mô tả ở ô Mô tả của form) */}
              {onApplyDescription && (
              <div className="bg-white p-4.5 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-stone-900 uppercase tracking-wider">
                    Mô tả sản phẩm
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={writeDescription}
                      disabled={descLoading}
                      className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 rounded-lg transition cursor-pointer disabled:opacity-60"
                    >
                      <span>{descLoading ? 'Đang viết...' : descDraft ? 'Viết lại' : 'Viết mô tả'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(descDraft, 'desc')}
                      disabled={!descDraft}
                      className="text-xs font-bold text-stone-600 hover:text-stone-900 px-2.5 py-1 rounded-lg hover:bg-stone-100 border border-stone-200 transition cursor-pointer disabled:opacity-40"
                    >
                      <span>{copiedField === 'desc' ? 'Đã chép' : 'Sao chép'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleApplySingleDescription}
                        disabled={!descDraft}
                        className="text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg transition cursor-pointer disabled:opacity-40"
                      >
                        <span>{appliedField === 'desc' ? 'Đã áp dụng' : 'Dùng mô tả này'}</span>
                    </button>
                  </div>
                </div>

                {descError && <p className="text-[11px] font-semibold text-rose-700">{descError}</p>}
                <div className="relative">
                  <textarea
                    rows={7}
                    placeholder="Chọn tên, giá, thẻ và chất liệu xong thì bấm “Viết mô tả”. AI sẽ viết dựa trên những gì bạn đã chọn."
                    value={descDraft}
                    onChange={e => setDescDraft(e.target.value)}
                    aria-label="Mô tả sản phẩm (có thể sửa)"
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 font-sans leading-relaxed resize-y max-h-64 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              )}

              {/* SECTION 1: Thẻ tag */}
              <div className="bg-white p-4.5 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-stone-900 uppercase tracking-wider">
                    Thẻ tìm kiếm
                  </h4>
                  <div className="flex items-center gap-2">
                  {selectedTags.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTags([])}
                      className="text-xs font-bold text-stone-500 hover:text-stone-800 px-2 py-1 rounded-lg hover:bg-stone-100 cursor-pointer"
                    >
                      Bỏ chọn hết
                    </button>
                  )}
                  {onApplyTags && (
                    <button
                      type="button"
                      onClick={handleApplySingleTags}
                      disabled={selectedTags.length === 0}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>{appliedField === 'tags' ? 'Đã thêm' : `Dùng ${selectedTags.length} thẻ đã chọn`}</span>
                    </button>
                  )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    ...(data.suggested_tags ?? []),
                    ...selectedTags.filter(t => !(data.suggested_tags ?? []).some(s => sameTag(s, t))),   // thẻ seller tự thêm
                  ].map(tag => {
                    const on = selectedTags.some(t => sameTag(t, tag));
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleTag(tag)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          on
                            ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                            : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100 hover:border-stone-300'
                        }`}
                      >
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    value={customTagInput}
                    onChange={e => setCustomTagInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomTag(); } }}
                    maxLength={20}
                    placeholder="Thêm thẻ khác..."
                    className="flex-1 px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={addCustomTag}
                    disabled={!customTagInput.trim()}
                    className="px-3 py-1.5 rounded-xl bg-stone-800 text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Thêm
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="py-12 text-center text-xs text-stone-500">
              Nhập tên sản phẩm (ít nhất 2 từ) ở trên rồi bấm "Gợi ý lại".
            </p>
          )}
        </div>

        {/* Modal Footer / Action Bar */}
        <div className="p-3.5 sm:p-4 bg-white border-t border-stone-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition cursor-pointer"
          >
            {mode === 'inline' ? 'Thu gọn' : 'Đóng'}
          </button>

          <div className="flex items-center gap-3 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => handleApplyAllChanges()}
              disabled={!data || loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <span>Dùng tất cả gợi ý</span>
            </button>
          </div>
        </div>

        {overwriteAsk && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-stone-900/50 p-4 animate-fade-in" role="alertdialog" aria-modal="true" aria-labelledby="overwrite-title">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden">
              <div className="p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="space-y-1">
                    <h4 id="overwrite-title" className="text-sm font-black text-stone-900">Thay nội dung bạn đã viết?</h4>
                  </div>
                </div>
              </div>
              <div className="px-5 py-3 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setOverwriteAsk(false)}
                  className="px-4 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-300 hover:bg-stone-100 rounded-xl cursor-pointer"
                >
                  Giữ nội dung của tôi
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyAllChanges(true)}
                  className="px-4 py-2 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs cursor-pointer"
                >
                  Dùng gợi ý mới
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
  );

  if (mode === 'inline') {
    return cardContent;
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in font-sans">
      {cardContent}
    </div>
  );
}

export default SmartProductAiModal;
