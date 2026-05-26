import { ExternalLink, MapPin, Clock, Star, Bookmark, CheckCircle, XCircle, Building2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'
import type { Job } from '../../types'
import { api } from '../../lib/api'
import { useStore } from '../../store/store'

const ATS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  greenhouse: { bg: 'bg-emerald/10', text: 'text-emerald', label: 'Greenhouse' },
  lever:       { bg: 'bg-azure/10',   text: 'text-azure',   label: 'Lever' },
  ashby:       { bg: 'bg-gold/10',    text: 'text-gold',    label: 'Ashby' },
  smartrecruiters: { bg: 'bg-amber/10', text: 'text-amber', label: 'SmartRec' },
  workday:     { bg: 'bg-navy-muted', text: 'text-navy',    label: 'Workday' },
  linkedin:    { bg: 'bg-azure/10',   text: 'text-azure',   label: 'LinkedIn' },
}

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  new:      { label: 'New',      cls: 'bg-gold/10 text-gold border-gold/30' },
  saved:    { label: 'Saved',    cls: 'bg-azure/10 text-azure border-azure/30' },
  applied:  { label: 'Applied',  cls: 'bg-emerald/10 text-emerald border-emerald/30' },
  rejected: { label: 'Rejected', cls: 'bg-crimson/10 text-crimson border-crimson/30' },
}

function ScoreRing({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  const color = pct >= 70 ? '#1E5C38' : pct >= 40 ? '#B8860B' : '#94A3B8'
  const bg = pct >= 70 ? '#E8F5EE' : pct >= 40 ? '#FFF8E7' : '#F8FAFC'
  return (
    <div className="relative w-12 h-12 shrink-0">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="15" fill={bg} stroke="#E2E8F0" strokeWidth="2.5" />
        <circle
          cx="18" cy="18" r="15" fill="none"
          stroke={color} strokeWidth="2.5"
          strokeDasharray={`${pct * 0.94} 94`}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold" style={{ color }}>
        {pct}%
      </span>
    </div>
  )
}

interface Props {
  job: Job
  onTailor?: (job: Job) => void
}

export function JobCard({ job, onTailor }: Props) {
  const { updateJobStatus } = useStore()

  const setStatus = async (status: Job['status']) => {
    try {
      await api.updateJobStatus(job.id, status)
      updateJobStatus(job.id, status)
    } catch {}
  }

  const ats = ATS_STYLES[job.ats_platform] ?? { bg: 'bg-slate-100', text: 'text-slate-500', label: job.ats_platform }
  const statusCfg = STATUS_CONFIG[job.status] ?? STATUS_CONFIG.new
  const matchReasons: string[] = Array.isArray(job.match_reasons) ? job.match_reasons : []
  const timeAgo = job.discovered_at
    ? formatDistanceToNow(new Date(job.discovered_at), { addSuffix: true })
    : ''

  return (
    <div className="group relative flex gap-4 p-4 rounded-xl bg-white border border-slate-200 hover:border-navy/20 hover:shadow-card-hover transition-all duration-200 animate-fade-in">
      {/* Left accent line */}
      <div className={clsx(
        'absolute left-0 top-3 bottom-3 w-0.5 rounded-full',
        job.status === 'applied' ? 'bg-emerald' : job.status === 'saved' ? 'bg-azure' : 'bg-transparent group-hover:bg-gold',
      )} />

      {/* Score ring */}
      <ScoreRing score={job.match_score} />

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-navy truncate">{job.title}</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <Building2 size={11} className="text-slate-400 shrink-0" />
              <span className="text-xs text-slate-500 truncate font-medium">{job.company}</span>
              <span className={clsx('px-1.5 py-0.5 rounded text-[10px] font-bold', ats.bg, ats.text)}>
                {ats.label}
              </span>
            </div>
          </div>
          <span className={clsx('px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0', statusCfg.cls)}>
            {statusCfg.label}
          </span>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1.5 mb-2">
          <div className="flex items-center gap-1">
            <MapPin size={10} className="text-slate-400" />
            <span className="text-[11px] text-slate-500">{job.location}</span>
          </div>
          {job.salary && (
            <span className="text-[11px] text-emerald font-semibold">{job.salary}</span>
          )}
          {job.yoe_required && (
            <span className="text-[11px] text-slate-400">{job.yoe_required} YOE</span>
          )}
          <div className="flex items-center gap-1">
            <Clock size={10} className="text-slate-400" />
            <span className="text-[11px] text-slate-400">{timeAgo}</span>
          </div>
        </div>

        {/* Summary */}
        {job.summary && (
          <p className="text-[11px] text-slate-500 line-clamp-2 mb-2 leading-relaxed">{job.summary}</p>
        )}

        {/* Match skill tags */}
        {matchReasons.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {matchReasons.slice(0, 3).map((r, i) => (
              <span key={i} className="px-1.5 py-0.5 rounded bg-navy-muted text-navy text-[10px] font-medium border border-navy/10">
                {String(r).slice(0, 50)}
              </span>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-light transition-colors shadow-sm"
          >
            <ExternalLink size={11} />
            Apply
          </a>
          <button
            onClick={() => onTailor?.(job)}
            className="px-2.5 py-1.5 rounded-lg bg-gold/10 text-gold text-xs font-semibold border border-gold/20 hover:bg-gold hover:text-white transition-colors"
          >
            Tailor CV
          </button>
          {job.status !== 'saved' && (
            <button onClick={() => setStatus('saved')} title="Save" className="p-1.5 rounded-lg text-slate-400 hover:text-azure hover:bg-azure/10 transition-colors">
              <Bookmark size={13} />
            </button>
          )}
          {job.status !== 'applied' && (
            <button onClick={() => setStatus('applied')} title="Mark applied" className="p-1.5 rounded-lg text-slate-400 hover:text-emerald hover:bg-emerald/10 transition-colors">
              <CheckCircle size={13} />
            </button>
          )}
          {job.status !== 'rejected' && (
            <button onClick={() => setStatus('rejected')} title="Reject" className="p-1.5 rounded-lg text-slate-400 hover:text-crimson hover:bg-crimson/10 transition-colors">
              <XCircle size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
