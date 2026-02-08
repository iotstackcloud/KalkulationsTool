import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projects } from '@/lib/api';

export function useProjects() {
  return useQuery({ queryKey: ['projects'], queryFn: projects.list });
}

export function useProject(id: number) {
  return useQuery({ queryKey: ['projects', id], queryFn: () => projects.get(id), enabled: !!id });
}

export function useProjectSummary(id: number) {
  return useQuery({ queryKey: ['projects', id, 'summary'], queryFn: () => projects.summary(id), enabled: !!id });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: projects.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => projects.update(id, data),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['projects', vars.id] });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: projects.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useDuplicateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: projects.duplicate,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}
