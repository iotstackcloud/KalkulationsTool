import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { lineItems } from '@/lib/api';

export function useLineItems(titleId: number) {
  return useQuery({
    queryKey: ['lineItems', titleId],
    queryFn: () => lineItems.list(titleId),
    enabled: !!titleId,
  });
}

export function useCreateLineItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: lineItems.create,
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['lineItems', vars.title_id] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useBatchCreateLineItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ titleId, items }: { titleId: number; items: any[] }) =>
      lineItems.batchCreate(titleId, items),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lineItems'] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateLineItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => lineItems.update(id, data),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['lineItems', result.title_id] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useDeleteLineItem(titleId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: lineItems.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lineItems', titleId] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
