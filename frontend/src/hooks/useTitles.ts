import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { titles } from '@/lib/api';

export function useTitles(projectId: number) {
  return useQuery({
    queryKey: ['titles', projectId],
    queryFn: () => titles.list(projectId),
    enabled: !!projectId,
  });
}

export function useCreateTitle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: titles.create,
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['titles', vars.project_id] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateTitle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => titles.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['titles'] }),
  });
}

export function useDeleteTitle(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: titles.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['titles', projectId] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useCopyTitle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, targetProjectId }: { id: number; targetProjectId: number }) =>
      titles.copy(id, targetProjectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['titles'] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
