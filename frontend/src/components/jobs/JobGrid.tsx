import { useState } from 'react'
import { Loader2, ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import { JobCard } from './JobCard'
import { JobFilters } from './JobFilters'
import { useJobs } from '../../hooks/useJobs'
import { useStore } from '../../store/store'
import { TailoringModal } from '../resume/TailoringModal'
import type { Job } from '../../types'

export function JobGrid() {
  const { jobs, totalJobs, jobsLoading } = useJobs()
  const { jobsPage, setJobsPage } = useStore()
  const [tailorJob, setTailorJob] = useState<Job | null>(null)

  const totalPages = Math.ceil(totalJobs / 20)

  return (
    <div className="flex flex-col h-full">
      <JobFilters />

      {jobsLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={28} className="text-navy animate-spin" />
            <span className="text-sm text-slate-400 font-medium">Fetching jobs…</span>
          </div>
        </div>
      ) : jobs.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center py-12">
            <Inbox size={40} className="text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-500">No matching jobs</p>
            <p className="text-xs text-slate-400 mt-1">Agents are scanning — results appear automatically</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {jobs.map((job, i) => (
              <JobCard key={job.id || `ws-${job.external_id || i}`} job={job} onTailor={setTailorJob} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-200">
              <span className="text-xs text-slate-400">
                {totalJobs.toLocaleString()} jobs · page {jobsPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setJobsPage(jobsPage - 1)}
                  disabled={jobsPage <= 1}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-navy hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => setJobsPage(jobsPage + 1)}
                  disabled={jobsPage >= totalPages}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-navy hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {tailorJob && (
        <TailoringModal job={tailorJob} onClose={() => setTailorJob(null)} />
      )}
    </div>
  )
}
