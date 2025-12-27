import { NextRequest, NextResponse } from 'next/server';
import { fetchGoogleSheetsData, Offer } from '../../../../lib/data';

export async function GET(req: NextRequest) {
  const offers = await fetchGoogleSheetsData();
  const typeMap = new Map();
  offers.forEach((offer) => {
    // Use productType, fallback to title
    const type = (offer.productType || offer.title || '').toLowerCase();
    if (!type) return;
    if (!typeMap.has(type)) {
      typeMap.set(type, { productType: type, category: offer.category, count: 1 });
      console.log({ productType: type, category: offer.category, count: 1 });
    } else {
      typeMap.get(type).count++;
    }
  });
  return NextResponse.json(Array.from(typeMap.values()));
}