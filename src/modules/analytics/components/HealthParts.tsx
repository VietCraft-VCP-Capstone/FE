export function editLink(productId: string, field?: string | null): string {
  return `/seller/products?edit=${productId}${field ? `#${field}` : ''}`;
}

export function competitorPriceLink(category?: string | null): string {
  const clean = category?.trim();
  if (!clean || /^[a-f0-9]{24}$/i.test(clean)) {
    return '/seller/insights/competitors#gia';
  }
  return `/seller/insights/competitors?loai=${encodeURIComponent(clean)}#gia`;
}
