import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { articles } from '@/lib/api';

export function useArticles(params?: { search?: string; price_list_id?: number; limit?: number }) {
  return useQuery({
    queryKey: ['articles', params],
    queryFn: () => articles.list(params),
  });
}

export function useArticleSearch(search: string) {
  return useQuery({
    queryKey: ['articles', 'search', search],
    queryFn: () => articles.list({ search, limit: 20 }),
    enabled: search.length >= 2,
  });
}

export function useCreateArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: articles.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  });
}

export function useUpdateArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => articles.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  });
}

export function useDeleteArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: articles.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  });
}

export function useUploadArticles() {
  return useMutation({ mutationFn: articles.upload });
}

export function useImportArticles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: articles.import,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  });
}
