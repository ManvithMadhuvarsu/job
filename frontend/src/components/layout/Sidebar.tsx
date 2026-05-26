import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Map, Bot, FileText,
  Briefcase, Activity, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { useStore } from '../../store/store'
import clsx from 'clsx'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/map', icon: Map, label: 'Company Map' },
  { to: '/agents', icon: Bot, label: 'Agents' },
  { to: '/resume', icon: FileText, label: 'Resume AI' },
]

export function Sidebar() {
  const { sidebarOpen, setSidebarOpen, wsConnected, jobStats } = useStore()

  return (
    <aside
      className={clsx(
        'flex flex-col shrink-0 transition-all duration-300',
        'bg-sidebar-gradient border-r border-navy-light/30',
        sidebarOpen ? 'w-60' : 'w-16',
      )}
      style={{ background: 'linear-gradient(180deg, #0D1F3C 0%, #091628 100%)' }}
    >
      {/* Logo */}
      <div className={clsx(
        'flex items-center gap-3 border-b border-white/10',
        sidebarOpen ? 'px-5 py-5' : 'px-3 py-5 justify-center',
      )}>
        <div className="w-9 h-9 rounded-lg bg-gold flex items-center justify-center shrink-0 shadow-gold">
          <Briefcase size={17} className="text-white" />
        </div>
        {sidebarOpen && (
          <div className="min-w-0">
            <p className="text-sm font-serif font-bold text-white leading-tight tracking-wide">JobRadar</p>
            <p className="text-[9px] text-gold font-semibold tracking-[0.2em] uppercase">AI Intelligence</p>
          </div>
        )}
      </div>

      {/* Divider rule */}
      {sidebarOpen && <div className="rule-gold mx-5 opacity-60" />}

      {/* Nav */}
      <nav className="flex-1 py-5 space-y-0.5 px-2">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-150 group',
                sidebarOpen ? 'px-3 py-2.5' : 'px-2.5 py-2.5 justify-center',
                isActive
                  ? 'bg-white/10 text-white border-l-2 border-gold'
                  : 'text-white/50 hover:text-white hover:bg-white/6',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={17}
                  className={clsx('shrink-0 transition-colors', isActive ? 'text-gold' : 'text-white/40 group-hover:text-white/70')}
                />
                {sidebarOpen && <span className="truncate tracking-wide">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Live stats */}
      {sidebarOpen && (
        <div className="mx-3 mb-4 p-3 rounded-lg bg-white/5 border border-white/10">
          <div className="flex items-center gap-2 mb-2.5">
            <Activity size={11} className="text-gold" />
            <span className="text-[10px] font-bold text-gold tracking-[0.15em] uppercase">Live Stats</span>
          </div>
          <div className="space-y-1.5">
            <StatRow label="Total Jobs" value={jobStats.total} color="text-white" />
            <StatRow label="New" value={jobStats.new} color="text-gold" />
            <StatRow label="High Match" value={jobStats.high_match} color="text-emerald-400" />
            <StatRow label="Applied" value={jobStats.applied} color="text-blue-300" />
          </div>
        </div>
      )}

      {/* Connection status + toggle */}
      <div className={clsx(
        'flex items-center border-t border-white/10 py-3',
        sidebarOpen ? 'justify-between px-4' : 'justify-center px-2 flex-col gap-2',
      )}>
        <div className="flex items-center gap-2">
          <div className={clsx(
            'w-2 h-2 rounded-full',
            wsConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400',
          )} />
          {sidebarOpen && (
            <span className="text-[11px] text-white/40">{wsConnected ? 'Live' : 'Offline'}</span>
          )}
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded text-white/30 hover:text-white hover:bg-white/10 transition-colors"
        >
          {sidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>
    </aside>
  )
}

function StatRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[11px] text-white/40">{label}</span>
      <span className={clsx('text-[11px] font-bold tabular-nums', color)}>{value.toLocaleString()}</span>
    </div>
  )
}
