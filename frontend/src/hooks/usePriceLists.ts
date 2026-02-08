import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { priceLists } from '@/lib/api';

export function usePriceLists() {
  return useQuery({ queryKey: ['priceLists'], queryFn: priceLists.list });
}

export function usePriceListItems(id: number, search?: string) {
  return useQuery({
    queryKey: ['priceListItems', id, search],
    queryFn: () => priceLists.items(id, search),
    enabled: !!id,
  });
}

export function useUploadPriceList() {
  return useMutation({ mutationFn: priceLists.upload });
}

export function useImportPriceList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: priceLists.import,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['priceLists'] });
      qc.invalidateQueries({ queryKey: ['articles'] });
    },
  });
}

export function useDeletePriceList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: priceLists.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['priceLists'] }),
  });
}
