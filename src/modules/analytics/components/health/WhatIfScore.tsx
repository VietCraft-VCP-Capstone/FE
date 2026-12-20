import { decimal, scoreText } from '../../format';
import type { WhatIfResult as Result } from '../../healthTypes';
import type { HealthStatus } from '../../types';
import { Chip } from '../ui';
import { statusInfo } from './factorState';

export function WhatIfScore({ current, status, result, loading, message, labelOf }: {
  current: number;
  status: HealthStatus | null;
  result: Result | null;
  loading: boolean;
  message: string | null;
  labelOf: (key: string) => string;
}) {
  const info = result && result.status !== status ? statusInfo(result.status) : null;
  return (
    <div className="shrink-0 text-right" aria-live="polite" aria-busy={loading}>
      {loading ? (
        <div className="ml-auto h-9 w-24 animate-pulse rounded-lg bg-stone-200" aria-label="Đang chấm thử" />
      ) : (
        <p className="m-0 flex items-baseline justify-end gap-1.5">
          {result && result.delta !== 0 && <span className="text-sm text-stone-500 line-through">{scoreText(current)}</span>}
          <span className="text-3xl font-extrabold leading-none text-stone-900">{scoreText(result?.score ?? current)}</span>
          {result && result.delta > 0 && <span className="text-sm font-bold text-[#007700]">+{decimal(result.delta, 1)}</span>}
        </p>
      )}
      <div className="mt-1.5 flex justify-end">{info && <Chip tone={info.tone}>{info.label}</Chip>}</div>
      {result && result.estimate.length > 0 && <p className="m-0 mt-1 text-[11px] text-stone-500">{result.estimate.map(k => `${labelOf(k)} ước tính`).join(' · ')}</p>}
      {message && <p className="m-0 mt-1 max-w-48 text-xs text-amber-700">{message}</p>}
    </div>
  );
}
