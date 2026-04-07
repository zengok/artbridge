export interface PaginatedResult<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export const getPaginationOptions = (cursor?: string, limit: number = 20) => {
  const take = Math.min(Number(limit) || 20, 50);
  
  return {
    take: take + 1, // Fetch one extra to determine if there's more
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {})
  };
};

export const formatPaginatedResponse = <T extends { id: string }>(items: T[], take: number): PaginatedResult<T> => {
  let hasMore = false;
  let nextCursor = null;

  if (items.length > take) {
    hasMore = true;
    items.pop(); // Remove the extra item
  }

  if (items.length > 0) {
    nextCursor = items[items.length - 1].id;
  }

  return {
    data: items,
    nextCursor,
    hasMore
  };
};
