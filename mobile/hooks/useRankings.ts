import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

export const useCurrentMonthRankings = (category: string) => {
  return useQuery({
    queryKey: ['rankings', category],
    queryFn: async () => {
      const { data } = await api.get(`/rankings/${category}`);
      return data.data; // Array of MonthlyRanking
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
};
