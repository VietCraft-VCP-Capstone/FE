import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Modal } from 'antd';
import { InsightBlock } from '../components/InsightBlock';
import { InsightPage } from '../components/InsightPage';
import { HealthTheme } from '../components/health/HealthTheme';
import { AiInsights } from '../components/health/AiInsights';
import { ChecksCard } from '../components/health/ChecksCard';
import { CriteriaTable } from '../components/health/CriteriaTable';
import { DescriptionCard } from '../components/health/DescriptionCard';
import { competitorPriceLink } from '../components/HealthParts';
import { DetailHeader } from '../components/health/DetailHeader';
import { ImpactCard } from '../components/health/ImpactCard';
import { Recommendations } from '../components/health/Recommendations';
import { ReviewInsightsCard } from '../components/health/ReviewInsightsCard';
import { ScoreHero } from '../components/health/ScoreHero';
import { SearchInsightsCard } from '../components/health/SearchInsightsCard';
import { TagOpportunityTable } from '../components/health/TagOpportunityTable';
import { WhyScore } from '../components/health/WhyScore';
import { EvidenceDrawer } from '../components/evidence/EvidenceDrawer';
import { ListingTraffic } from '../components/ListingTraffic';
import { cleanTitle } from '../format';
import { useInsight } from '../hooks/useInsight';
import { INSIGHTS_ROOT } from '../nav';
import type { ListingHealth } from '../healthTypes';
import type { Evidence } from '../types/evidence';

const CARD = 'rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-2xs';
const STALE_POLL_MS = 5000;
const STALE_MAX_POLLS = 24;

export function ListingDetailPage() {
  const { id = '' } = useParams();
  return <ListingDetail key={id} id={id} />;
}

function ListingDetail({ id }: { id: string }) {
  const health = useInsight<ListingHealth>(id ? `/listings/${id}/health` : null, undefined, { keepPrevious: true });
  const polls = useRef(0);
  const { state: healthState, reload: reloadHealth } = health;
  const stale = healthState.kind === 'ready' && Boolean(healthState.data.stale);
  useEffect(() => {
    if (!stale || polls.current >= STALE_MAX_POLLS) return;
    const timer = window.setTimeout(() => {
      polls.current += 1;
      reloadHealth();
    }, STALE_POLL_MS);
    return () => window.clearTimeout(timer);
  }, [stale, healthState, reloadHealth]);
  const [showWhyModal, setShowWhyModal] = useState<boolean>(false);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const imageSectionRef = useRef<HTMLElement>(null);
  const descriptionSectionRef = useRef<HTMLElement>(null);
  const tagsSectionRef = useRef<HTMLDivElement>(null);
  const reviewSectionRef = useRef<HTMLElement>(null);

  const last = useRef<ListingHealth | null>(null);
  if (health.state.kind === 'ready') last.current = health.state.data;
  const ready = last.current;
  const productTitle = cleanTitle(ready?.title || 'Sản phẩm');
  const jumpToImages = () => imageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumpToDescription = () => descriptionSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumpToTags = () => tagsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumpToReviews = () => reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <HealthTheme>
      <InsightPage
        title="Tối ưu sản phẩm"
        breadcrumb={[{ label: 'Tối ưu sản phẩm', to: `${INSIGHTS_ROOT}/listings` }, { label: productTitle }]}
        header={<DetailHeader id={id} title={productTitle} thumbnail={ready?.thumbnail ?? null} data={ready} />}
      >
        <InsightBlock state={health.state} onRetry={health.reload}>
          {data => {
            const priceCompetitorHref = competitorPriceLink(data.search?.category);
            return (
              <div className="space-y-4">
                {data.stale && (
                  <p className="m-0 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
                    Đang cập nhật điểm theo nội dung mới nhất. Trang sẽ tự làm mới khi xong.
                  </p>
                )}
                <section className={`${CARD} grid grid-cols-1 gap-6 lg:grid-cols-12`}>
                  <div className="lg:col-span-3">
                    <ScoreHero data={data} />
                  </div>
                  <div className="lg:col-span-9 lg:border-l lg:border-stone-100 lg:pl-6">
                    <CriteriaTable
                      factors={data.factors}
                      checks={data.checks}
                      snapshot={data.content_snapshot}
                      onExplain={() => setShowWhyModal(true)}
                      onJumpToImages={jumpToImages}
                      onJumpToDescription={jumpToDescription}
                      onJumpToTags={jumpToTags}
                      onJumpToReviews={jumpToReviews}
                      priceCompetitorHref={priceCompetitorHref}
                    />
                  </div>
                </section>

                <Recommendations data={data} productId={id} priceCompetitorHref={priceCompetitorHref} />

                <div ref={tagsSectionRef}>
                  <TagOpportunityTable
                    keywords={data.tag_opportunities ?? []}
                    currentTags={data.content_snapshot?.tags}
                    productId={id}
                    onTagAttached={health.reload}
                    onOpenEvidence={setEvidence}
                  />
                </div>

              <AiInsights data={data} productId={id} sectionRef={imageSectionRef} />

              <DescriptionCard
                factor={data.factors?.find(f => f.key === 'description')}
                productId={id}
                sectionRef={descriptionSectionRef}
              />

              <ReviewInsightsCard
                factor={data.factors?.find(f => f.key === 'review')}
                productId={id}
                sectionRef={reviewSectionRef}
              />

              <details className="rounded-2xl border border-stone-200/90 bg-white shadow-2xs">
                <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-stone-700 sm:px-6">
                  Xem thêm: kiểm tra chi tiết, từ khoá khách tìm
                </summary>
                <div className="space-y-4 px-2 pb-2 sm:px-3 sm:pb-3">
                  <ChecksCard data={data} productId={id} />
                  <SearchInsightsCard productId={id} onTagAttached={health.reload} />
                  <ImpactCard productId={id} />
                </div>
              </details>

              <section className="pt-2">
                <h2 className="m-0 text-base font-bold text-stone-900">Phân tích thêm</h2>
                <p className="m-0 mt-1 text-sm text-stone-500">Lượt xem và đơn hàng</p>
                <ListingTraffic id={id} conversionDetail={null} />
              </section>

              <Modal
                open={showWhyModal}
                onCancel={() => setShowWhyModal(false)}
                footer={null}
                title="Cách tính độ hoàn thiện trang sản phẩm"
                width={520}
              >
                <WhyScore data={data} />
              </Modal>

              <EvidenceDrawer
                evidence={evidence}
                open={Boolean(evidence)}
                onClose={() => setEvidence(null)}
              />
            </div>
            );
          }}
        </InsightBlock>
      </InsightPage>
    </HealthTheme>
  );
}
