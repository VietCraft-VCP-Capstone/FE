import { useCallback, useEffect, useRef, useState } from 'react';
import type { InsightState } from './useInsight';
import type { ListingHealth } from '../healthTypes';
import type { ListingConversion } from '../types';

const STALE_POLL_MS = 5000;
const STALE_MAX_POLLS = 24;

type Insight<T> = { state: InsightState<T>; reload: () => void; refreshing?: boolean };

export function useListingSync(health: Insight<ListingHealth>, conversion: Insight<ListingConversion>) {
  const { state: healthState, reload: reloadHealth, refreshing = false } = health;
  const { state: convState, reload: reloadConversion } = conversion;
  const polls = useRef(0);
  const [gaveUp, setGaveUp] = useState(false);
  const stale = healthState.kind === 'ready' && Boolean(healthState.data.stale);
  useEffect(() => {
    if (!stale || refreshing) return;
    if (polls.current >= STALE_MAX_POLLS) {
      setGaveUp(true);
      return;
    }
    const timer = window.setTimeout(() => {
      polls.current += 1;
      reloadHealth();
    }, STALE_POLL_MS);
    return () => window.clearTimeout(timer);
  }, [stale, refreshing, healthState, reloadHealth]);
  const retryStale = useCallback(() => {
    polls.current = 0;
    setGaveUp(false);
    reloadHealth();
  }, [reloadHealth]);

  const healthKey = healthState.kind === 'ready' ? `${healthState.data.score}|${healthState.data.status}|${healthState.data.computed_at ?? ''}` : null;
  const lastHealthKey = useRef<string | null>(null);
  const firstSynced = useRef(false);
  const convData = convState.kind === 'ready' || convState.kind === 'insufficient' ? convState.data : undefined;
  const missingListing = convData?.diagnosis?.verdict?.listing_ok == null;
  useEffect(() => {
    if (!healthKey) return;
    if (lastHealthKey.current && lastHealthKey.current !== healthKey) reloadConversion();
    lastHealthKey.current = healthKey;
  }, [healthKey, reloadConversion]);
  useEffect(() => {
    if (!healthKey || !convData || firstSynced.current) return;
    firstSynced.current = true;
    if (missingListing) reloadConversion();
  }, [healthKey, convData, missingListing, reloadConversion]);

  return { gaveUp: stale && gaveUp, retryStale };
}
