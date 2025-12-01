export interface StockImage {
  id: string;
  url: string;
  photographer: string;
  platform: 'Unsplash' | 'Pexels';
}

export const searchStockImages = async (query: string): Promise<StockImage[]> => {
  // Simulate API network latency
  await new Promise(resolve => setTimeout(resolve, 600));

  // If query is empty, provide some default trending topics
  const searchTerm = query || 'business';

  // We use loremflickr to simulate keyword-based stock search
  // In a real app, this would fetch from https://api.unsplash.com/search/photos
  return Array.from({ length: 12 }).map((_, i) => ({
    id: `stock-${i}-${Date.now()}`,
    url: `https://loremflickr.com/800/600/${encodeURIComponent(searchTerm)}?lock=${i + 1}`,
    photographer: `Photographer ${i + 1}`,
    platform: i % 2 === 0 ? 'Unsplash' : 'Pexels'
  }));
};
