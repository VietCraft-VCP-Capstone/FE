import type { HealthCheck, HealthFactorV3, ImageAi, ImageEvidence } from '../../healthTypes';
import type { Tone } from '../ui';
import {
  externalSourceText,
  INTRA_DUPLICATE_INFO,
  QUALITY_ISSUE_INFO,
  SHOP_DUPLICATE_INFO,
  SIMILAR_SHOP_INFO,
  VERDICT_INFO,
} from './imageVerdictText';
import { duplicateRefs, type DuplicateRef } from './duplicateRefData';

export type ImageOutcome = 'pass' | 'fail' | 'warn' | 'unknown';

export interface ReasonChip {
  label: string;
  tip: string;
  tone: Tone;
}

export interface EvaluatedImage {
  index: number;
  url: string;
  ai?: ImageAi;
  outcome: ImageOutcome;
  statusLabel: string;
  shortTag: string;
  tone: Tone;
  chips: ReasonChip[];
  dupRefs: DuplicateRef[];
  countedInScore: boolean;
  partialCredit: boolean;
  supportsFeedback: boolean;
}

export interface ImageEvaluationSummary {
  items: EvaluatedImage[];
  passed: EvaluatedImage[];
  failed: EvaluatedImage[];
  warned: EvaluatedImage[];
  unknown: EvaluatedImage[];
  target: number | null;
}

function checkMap(checks?: HealthCheck[]): Map<string, HealthCheck> {
  return new Map((checks ?? []).map(c => [c.id, c]));
}

function compactTag(chips: ReasonChip[], fallback: string): string {
  if (!chips.length) return fallback;
  return chips.length > 1 ? `${chips[0].label} +${chips.length - 1}` : chips[0].label;
}

function evaluateOne(
  img: ImageEvidence,
  index: number,
  byId: Map<string, HealthCheck>,
  techFailure: boolean,
  list: ImageEvidence[],
): EvaluatedImage {
  const ai = img.ai;
  const issues = Array.isArray(img.issues) ? img.issues : [];
  const intraDup = Boolean(img.duplicate);
  const dupWarnCheck = byId.get(`duplicate_same_shop:${index}`);
  const dupSimilar = dupWarnCheck?.severity === 'info';
  const sameShopWarn = ai?.verdict === 'duplicate' || dupWarnCheck?.severity === 'warn';
  const externalCheck = byId.get(`duplicate_external:${index}`);
  const externalHost = externalCheck?.severity === 'warn' ? String(externalCheck.evidence?.host ?? '') : '';
  const mismatchPenalty = ai?.verdict === 'mismatch' && Boolean(ai.counted);
  const mismatchHint = ai?.verdict === 'mismatch' && !ai.counted;

  const failChips: ReasonChip[] = [];
  const warnChips: ReasonChip[] = [];

  if (intraDup) {
    failChips.push({ label: INTRA_DUPLICATE_INFO.short, tip: INTRA_DUPLICATE_INFO.text, tone: 'bad' });
  }
  if (sameShopWarn) {
    failChips.push({ label: SHOP_DUPLICATE_INFO.short, tip: SHOP_DUPLICATE_INFO.text, tone: 'bad' });
  }
  for (const code of issues) {
    const info = QUALITY_ISSUE_INFO[code];
    failChips.push({
      label: info?.short ?? code,
      tip: info?.text ?? `Lỗi chất lượng: ${code}`,
      tone: 'bad',
    });
  }
  if (mismatchPenalty) {
    failChips.push({ label: 'Sai tên SP', tip: VERDICT_INFO.mismatch.text, tone: 'bad' });
  }

  if (mismatchHint) {
    warnChips.push({ label: VERDICT_INFO.mismatch.label, tip: VERDICT_INFO.mismatch.text, tone: 'warn' });
  }
  if (externalHost) {
    warnChips.push({ label: `Nguồn ${externalHost}`, tip: externalSourceText(externalHost), tone: 'warn' });
  }
  if (dupSimilar) {
    warnChips.push({ label: SIMILAR_SHOP_INFO.short, tip: SIMILAR_SHOP_INFO.text, tone: 'warn' });
  }

  const supportsFeedback = ai?.verdict === 'duplicate' || ai?.verdict === 'mismatch';
  const dupRefs = duplicateRefs(img, list, [dupWarnCheck, byId.get(`duplicate_other_shop:${index}`)]);

  if (failChips.length > 0) {
    const chips = [...failChips, ...warnChips];
    const partialCredit = !intraDup && !sameShopWarn && !mismatchPenalty && issues.length > 0;
    return {
      index,
      url: img.url,
      ai,
      outcome: 'fail',
      statusLabel: 'Chưa đạt',
      shortTag: compactTag(chips, 'Chưa đạt'),
      tone: 'bad',
      chips,
      dupRefs,
      countedInScore: false,
      partialCredit,
      supportsFeedback,
    };
  }

  if (warnChips.length > 0) {
    return {
      index,
      url: img.url,
      ai,
      outcome: 'warn',
      statusLabel: 'Kiểm tra',
      shortTag: compactTag(warnChips, 'Kiểm tra'),
      tone: 'warn',
      chips: warnChips,
      dupRefs,
      countedInScore: true,
      partialCredit: false,
      supportsFeedback,
    };
  }

  if (ai?.verdict === 'unanalyzed' || (techFailure && !ai)) {
    return {
      index,
      url: img.url,
      ai,
      outcome: 'unknown',
      statusLabel: 'Chưa đọc',
      shortTag: 'Chưa đọc',
      tone: 'neutral',
      chips: [{ label: 'Chưa đọc được', tip: VERDICT_INFO.unanalyzed.text, tone: 'neutral' }],
      dupRefs: [],
      countedInScore: true,
      partialCredit: false,
      supportsFeedback: false,
    };
  }

  return {
    index,
    url: img.url,
    ai,
    outcome: 'pass',
    statusLabel: 'Đạt',
    shortTag: 'Đạt',
    tone: 'good',
    chips: [],
    dupRefs,
    countedInScore: true,
    partialCredit: false,
    supportsFeedback: false,
  };
}

export function evaluateImages(factors?: HealthFactorV3[], checks?: HealthCheck[]): ImageEvaluationSummary {
  const imageFactor = factors?.find(f => f.key === 'image');
  const raw = imageFactor?.evidence?.images;
  const list: ImageEvidence[] = Array.isArray(raw) ? raw : [];
  const rawTarget = Number(imageFactor?.evidence?.target);
  const target = Number.isFinite(rawTarget) && rawTarget > 0 ? Math.round(rawTarget) : null;
  const byId = checkMap(checks);
  const techFailure = imageFactor?.state === 'technical_failure';
  const items = list.map((img, index) => evaluateOne(img, index, byId, techFailure, list));

  return {
    items,
    passed: items.filter(i => i.outcome === 'pass'),
    failed: items.filter(i => i.outcome === 'fail'),
    warned: items.filter(i => i.outcome === 'warn'),
    unknown: items.filter(i => i.outcome === 'unknown'),
    target,
  };
}
