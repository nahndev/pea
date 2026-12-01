import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isScheduled } from '../job-triggers';
import type { JobInput, JobListParams } from '../jobs.schemas';
import { jobsService } from '../services/jobs.service';

export const useJobs = (params: JobListParams = {}) => useQuery({ queryKey: ['jobs', 'list', params], queryFn: () => jobsService.list(params) });

/** For the menu badge: jobs with an active schedule; shares the cache of the unsorted list */
export const useActiveJobCount = () => {
  const { data } = useJobs();
  return data?.filter(isScheduled).length ?? 0;
};

export const useJob = (jobId: string) => useQuery({ queryKey: ['jobs', jobId], queryFn: () => jobsService.get(jobId) });

/** Resources count the jobs using them */
export const useCreateJob = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JobInput) => jobsService.create(input),
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['jobs'] }), queryClient.invalidateQueries({ queryKey: ['resources'] })]),
  });
};

export const useUpdateJob = (jobId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JobInput) => jobsService.update(jobId, input),
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['jobs'] }), queryClient.invalidateQueries({ queryKey: ['resources'] })]),
  });
};

export const useDeleteJob = (jobId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => jobsService.remove(jobId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['jobs', jobId] });
      return queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['jobs', 'list'] }),
  });
};
