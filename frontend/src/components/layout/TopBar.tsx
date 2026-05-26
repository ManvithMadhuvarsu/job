import { useLocation } from 'react-router-dom'
import { RefreshCw, Wifi, WifiOff, Search } from 'lucide-react'
import { useStore } from '../../store/store'
import { api } from '../../lib/api'
import clsx from 'clsx'

const PAGE_TITLES: Record<string, { title: string; sub: string }> = {
  '/': { title: 'Dashboard', sub: 'Live job intelligence' },
  '/map': { title: 'Company Map', sub: 'Geographic hiring activity' },
  '/agents': { title: 'Agent Monitor', sub: 'Continuous search agents' },
  '/resume': { title: 'Resume AI', sub: 'Tailored application documents' },
}

export function TopBar() {
  const { pathname } = useLocation()
  const { wsConnected, lastEvent, jobStats } = useStore()
  const page = PAGE_TITLES[pathname] ?? { title: 'JobRadar AI', sub: '' }

  const triggerSearch = async () => {
    try { await api.triggerAgent('job_searcher') } catch {}
  }

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-slate-200 bg-white shrink-0">
      {/* Page title */}
      <div>
        <h1 className="text-sm font-serif font-semibold text-navy">{page.title}</h1>
        <p className="text-[10px] text-slate-400 font-medium tracking-wide">
          {lastEvent ? (
            <>event: <span className="text-navy-light font-mono">{lastEvent}</span></>
          ) : (
            page.sub
          )}
        </p>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-3">
        {/* Quick chips */}
        <div className="hidden md:flex items-center gap-4 text-[11px]">
          <Chip label="Total" value={jobStats.total} color="text-slate-500" />
          <Chip label="New" value={jobStats.new} color="text-amber" />
          <Chip label="≥70% match" value={jobStats.high_match} color="text-emerald" />
        </div>

        {/* Trigger search */}
        <button
          onClick={triggerSearch}
          title="Trigger job search now"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-light transition-colors shadow-sm"
        >
          <Search size={12} />
          <span className="hidden sm:inline">Search Now</span>
        </button>

        {/* WS status */}
        <div className={clsx(
          'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border',
          wsConnected
            ? 'bg-emerald/10 text-emerald border-emerald/20'
            : 'bg-crimson/10 text-crimson border-crimson/20',
        )}>
          {wsConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
          <span className="hidden sm:inline">{wsConnected ? 'Live' : 'Offline'}</span>
        </div>
      </div>
    </header>
  )
}

function Chip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-slate-400">{label}</span>
      <span className={clsx('font-bold tabular-nums', color)}>{value.toLocaleString()}</span>
    </div>
  )
}
