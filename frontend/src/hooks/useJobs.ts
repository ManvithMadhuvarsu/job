import { useEffect, useCallback } from 'react'
import { useStore } from '../store/store'
import { api } from '../lib/api'

export function useJobs() {
  const {
    jobsPage, activeFilters, setJobs, setJobStats,
    setJobsLoading, jobsLoading, jobs, totalJobs,
  } = useStore()

  const fetchJobs = useCallback(async () => {
    setJobsLoading(true)
    try {
      const params: Record<string, string | number> = { page: jobsPage, page_size: 20 }
      if (activeFilters.status) params.status = activeFilters.status
      if (activeFilters.min_score) params.min_score = activeFilters.min_score
      if (activeFilters.location) params.location = activeFilters.location
      if (activeFilters.search) params.search = activeFilters.search
      const data = await api.getJobs(params)
      setJobs(data.jobs, data.total)
    } catch (e) {
      console.error('Failed to fetch jobs:', e)
    } finally {
      setJobsLoading(false)
    }
  }, [jobsPage, activeFilters])

  const fetchStats = useCallback(async () => {
    try {
      const stats = await api.getJobStats()
      setJobStats(stats)
    } catch {}
  }, [])

  useEffect(() => { fetchJobs() }, [fetchJobs])
  useEffect(() => { fetchStats() }, [fetchStats])

  return { jobs, totalJobs, jobsLoading, refetch: fetchJobs }
}
