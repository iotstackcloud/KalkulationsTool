import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settings } from '@/lib/api';

export function useSettings() {
  return useQuery({ queryKey: ['settings'], queryFn: settings.get });
}

export function useUpdateSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) => settings.update(key, value),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
      // Also invalidate project summaries since they depend on internal_hourly_rate
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
