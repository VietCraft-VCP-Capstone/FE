import { useEffect, useState } from 'react';
import { analyticsApi } from '../../services/analyticsApi';
import type { WhatIfChanges, WhatIfResult } from '../../healthTypes';

const DEBOUNCE_MS = 600;
const FLAGS = ['add_size', 'add_material', 'fix_not_title', 'tags_fill'] as const;
const NOT_SCORABLE = 'Chưa chấm thử được cho sản phẩm này';
const RATE_LIMITED = 'Bạn thử quá nhiều lần, đang giữ kết quả trước. Vui lòng đợi một phút.';

export function mergeChanges(list: WhatIfChanges[]): WhatIfChanges {
  const out: WhatIfChanges = {};
  const images = Math.min(10, list.reduce((s, c) => s + (c.images_add ?? 0), 0));
  const words = Math.min(1000, Math.max(0, ...list.map(c => c.words_add ?? 0)));
  if (images) out.images_add = images;
  if (words) out.words_add = words;
  for (const f of FLAGS) if (list.some(c => c[f])) out[f] = true;
  return out;
}

export const isEmptyChanges = (c: WhatIfChanges) => Object.keys(c).length === 0;

export function useWhatIf(productId: string, changes: WhatIfChanges, base: number | null = null) {
  const [result, setResult] = useState<WhatIfResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const key = JSON.stringify(changes);

  useEffect(() => {
    if (isEmptyChanges(changes)) {
      setResult(null);
      setMessage(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      analyticsApi.whatIf(productId, changes, controller.signal)
        .then(r => {
          if (controller.signal.aborted) return;
          setResult(r);
          setMessage(r ? null : NOT_SCORABLE);
          setLoading(false);
        })
        .catch(err => {
          if (controller.signal.aborted || err?.code === 'ERR_CANCELED') return;
          setMessage(err?.response?.status === 429 ? RATE_LIMITED : 'Chưa chấm thử được, vui lòng thử lại.');
          setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [key, productId, base]);

  return { result, message, loading };
}
