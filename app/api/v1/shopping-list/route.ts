import { NextRequest, NextResponse } from 'next/server';
import { fetchGoogleSheetsData, Offer } from '../../../../lib/data';

// Helper: get suggestions for item names/categories
function getSuggestions(offers: Offer[], query: string) {
  if (!query || query.length < 2) return [];
  const searchTerm = query.toLowerCase();
  const suggestionMap = new Map<string, { category: string; count: number; exactProductType?: string }>();
  offers.forEach((offer) => {
    // Try productType, then fallback to title, then description
    const productType = (offer.productType || offer.title || offer.description || '').toLowerCase();
    if (productType && (productType.includes(searchTerm) || searchTerm.includes(productType))) {
      const existing = suggestionMap.get(productType);
      if (!existing) {
        suggestionMap.set(productType, {
          category: offer.category,
          count: 1,
          exactProductType: productType,
        });
      } else {
        existing.count += 1;
      }
    }
  });
  return Array.from(suggestionMap.entries())
    .map(([productType, data]) => ({
      name: productType.charAt(0).toUpperCase() + productType.slice(1),
      category: data.category,
      count: data.count,
      exactProductType: data.exactProductType,
    }))
    .sort((a, b) => b.count - a.count);
}

// Helper: find best matching offers for an item
function findMatchingOffers(offers: Offer[], itemName: string, itemCategory: string) {
  const searchTerm = itemName.toLowerCase();
  const matches = offers
    .map((offer) => {
      let score = 0;
      const productType = (offer.productType || offer.title || offer.description || '').toLowerCase();
      if (productType === searchTerm) score += 10;
      if (offer.title.toLowerCase().includes(searchTerm)) score += 5;
      if (offer.category.toLowerCase() === itemCategory.toLowerCase()) score += 2;
      if (offer.description.toLowerCase().includes(searchTerm)) score += 1;
      return { offer, score };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || (a.offer.discountedPrice || Infinity) - (b.offer.discountedPrice || Infinity));
  return matches;
}

// Helper: analyze shopping list and return receipts
function analyzeShoppingList(offers: Offer[], items: Array<{ name: string; category: string; quantity: number }>) {
  const supermarketMap = new Map<string, any>();
  const itemBestDeals = new Map<string, { offer: Offer; score: number; storeName: string; price: number }>();
  const itemsWithNoMatches: string[] = [];
  for (const item of items) {
    const matches = findMatchingOffers(offers, item.name, item.category);
    if (matches.length === 0) {
      itemsWithNoMatches.push(item.name);
      continue;
    }
    const supermarketMatches = new Map<string, { offer: Offer; score: number }>();
    let bestDeal: { offer: Offer; score: number; storeName: string; price: number } | null = null;
    matches.forEach((match) => {
      const supermarket = match.offer.brand;
      const price = match.offer.discountedPrice || match.offer.originalPrice || 0;
      const existing = supermarketMatches.get(supermarket);
      if (!existing || price < (existing.offer.discountedPrice || existing.offer.originalPrice || 0)) {
        supermarketMatches.set(supermarket, match);
      }
      if (!bestDeal || price < bestDeal.price) {
        bestDeal = {
          offer: match.offer,
          score: match.score,
          storeName: supermarket,
          price,
        };
      }
    });
    if (bestDeal) {
      itemBestDeals.set(item.name, bestDeal);
    }
    supermarketMatches.forEach((match, supermarket) => {
      const price = match.offer.discountedPrice || match.offer.originalPrice || 0;
      if (!supermarketMap.has(supermarket)) {
        supermarketMap.set(supermarket, {
          name: supermarket,
          items: [],
          totalPrice: 0,
          itemsFound: 0,
          totalItems: items.length,
        });
      }
      const supermarketData = supermarketMap.get(supermarket);
      const existingItem = supermarketData.items.find((i: any) => i.itemName === item.name);
      if (!existingItem) {
        supermarketData.items.push({
          itemName: item.name,
          productName: match.offer.title,
          quantity: item.quantity,
          price: price * item.quantity,
          offer: match.offer,
          matchScore: match.score,
          category: item.category,
        });
        supermarketData.totalPrice += price * item.quantity;
        supermarketData.itemsFound++;
      }
    });
  }
  // Optimized deal: best price for each item
  const optimizedItems: any[] = [];
  items.forEach((shoppingItem) => {
    const bestDeal = itemBestDeals.get(shoppingItem.name);
    if (bestDeal) {
      optimizedItems.push({
        itemName: shoppingItem.name,
        productName: bestDeal.offer.title,
        quantity: shoppingItem.quantity,
        price: bestDeal.price * shoppingItem.quantity,
        storeName: bestDeal.storeName,
        offer: bestDeal.offer,
        matchScore: bestDeal.score,
        category: shoppingItem.category,
      });
    }
  });
  // Sort supermarkets: more items found first, then lower total price
  const supermarketTotals = Array.from(supermarketMap.values()).sort((a, b) => {
    if (a.itemsFound !== b.itemsFound) return b.itemsFound - a.itemsFound;
    return a.totalPrice - b.totalPrice;
  });
  return { optimizedDeal: optimizedItems, supermarketTotals, itemsWithNoMatches };
}

// POST /api/v1/shopping-list/analyze
export async function POST(req: NextRequest) {
  const { items, action, query, category } = await req.json();
  const offers = await fetchGoogleSheetsData();
  console.log('Loaded offers:', offers.length);
  if (offers.length > 0) {
    console.log('First offer:', offers[0]);
  }

  if (action === 'analyze') {
    const result = analyzeShoppingList(offers, items || []);
    return NextResponse.json(result);
  }

  if (action === 'suggestions') {
    const suggestions = getSuggestions(offers, query || '');
    return NextResponse.json({ suggestions });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}