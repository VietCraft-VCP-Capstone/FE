import { useState, useRef } from 'react';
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
import { ListingAxisCard } from '../components/health/ListingAxisCard';
import { MarketAxisCard } from '../components/health/MarketAxisCard';
import { SearchInsightsCard } from '../components/health/SearchInsightsCard';
import { TagOpportunityTable } from '../components/health/TagOpportunityTable';
import { VerdictBanner } from '../components/health/VerdictBanner';
import { WhyScore } from '../components/health/WhyScore';
import { EvidenceDrawer } from '../components/evidence/EvidenceDrawer';
import { ListingTraffic } from '../components/ListingTraffic';
import { cleanTitle } from '../format';
import { useInsight } from '../hooks/useInsight';
import { useListingSync } from '../hooks/useListingSync';
import { INSIGHTS_ROOT } from '../nav';
import type { ListingHealth } from '../healthTypes';
import type { ListingConversion } from '../types';
import type { Evidence } from '../types/evidence';

export function ListingDetailPage() {
  const { id = '' } = useParams();
  return <ListingDetail key={id} id={id} />;
}

function ListingDetail({ id }: { id: string }) {
  const health = useInsight<ListingHealth>(id ? `/listings/${id}/health` : null, undefined, { keepPrevious: true });
  const conversion = useInsight<ListingConversion>(id ? `/listings/${id}/conversion` : null);
  const { gaveUp, retryStale } = useListingSync(health, conversion);
  const [showWhyModal, setShowWhyModal] = useState<boolean>(false);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const imageSectionRef = useRef<HTMLElement>(null);
  const descriptionSectionRef = useRef<HTMLElement>(null);
  const tagsSectionRef = useRef<HTMLDivElement>(null);
  const reviewSectionRef = useRef<HTMLElement>(null);
  const criteriaRef = useRef<HTMLDetailsElement>(null);

  const last = useRef<ListingHealth | null>(null);
  if (health.state.kind === 'ready') last.current = health.state.data;
  const ready = last.current;
  const productTitle = cleanTitle(ready?.title || 'Sản phẩm');
  const jumpToImages = () => imageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumpToDescription = () => descriptionSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumpToTags = () => tagsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumpToReviews = () => reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const openCriteria = () => {
    if (!criteriaRef.current) return;
    criteriaRef.current.open = true;
    criteriaRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const verdict = conversion.state.kind === 'ready' || conversion.state.kind === 'insufficient' ? conversion.state.data?.diagnosis?.verdict : null;
  const relaxed = Boolean(verdict?.listing_ok || verdict?.tone === 'good');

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
                  <p className="m-0 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
                    Đang cập nhật điểm theo nội dung mới nhất. Trang sẽ tự làm mới khi xong.
                    {gaveUp && <button type="button" onClick={retryStale} className="cursor-pointer rounded-md border border-amber-300 bg-white px-2 py-0.5 font-semibold text-amber-800 hover:border-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-600">Thử lại</button>}
                  </p>
                )}
                <VerdictBanner verdict={verdict} health={data} loading={conversion.state.kind === 'loading'} failed={['error', 'unavailable'].includes(conversion.state.kind)} onRetry={conversion.reload} />

                <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
                  <ListingAxisCard data={data} onOpenDetail={openCriteria} />
                  <MarketAxisCard state={conversion.state} onRetry={conversion.reload} />
                </div>

                <Recommendations data={data} productId={id} priceCompetitorHref={priceCompetitorHref} title={relaxed ? 'Có thể làm thêm (không gấp)' : 'Nên làm trước'} relaxed={relaxed} />

                <details ref={criteriaRef} className="group rounded-2xl border border-stone-200/90 bg-white shadow-2xs">
                  <summary className="cursor-pointer list-none rounded-2xl px-5 py-4 text-sm font-semibold text-stone-700 marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007700] sm:px-6">
                    <span aria-hidden className="inline-block transition-transform group-open:rotate-90">▸</span> Chi tiết từng tiêu chí
                  </summary>
                  <div className="px-5 pb-5 sm:px-6">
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
                </details>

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
                <h2 className="m-0 text-base font-bold text-stone-900">Lượt xem &amp; đơn theo ngày</h2>
                <ListingTraffic id={id} conversion={conversion} conversionDetail={null} />
              </section>

              <Modal
                open={showWhyModal}
                onCancel={() => setShowWhyModal(false)}
                footer={null}
                title="Cách tính độ hoàn thiện tin đăng"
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
