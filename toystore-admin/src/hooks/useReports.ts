import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../api/reports.api';

export const useRevenueReport = (startDate: string, endDate: string) => {
  return useQuery({
    queryKey: ['revenue', startDate, endDate],
    queryFn: () => reportsApi.getRevenue(startDate, endDate),
    enabled: !!startDate && !!endDate,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useTopProductsReport = (startDate: string, endDate: string, limit: number = 10) => {
  return useQuery({
    queryKey: ['topProducts', startDate, endDate, limit],
    queryFn: () => reportsApi.getTopProducts(startDate, endDate, limit),
    enabled: !!startDate && !!endDate,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useSummaryReport = (startDate: string, endDate: string) => {
  return useQuery({
    queryKey: ['summary', startDate, endDate],
    queryFn: () => reportsApi.getSummary(startDate, endDate),
    enabled: !!startDate && !!endDate,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};