import { useEffect } from 'react'
import {
  TrendingUp, Briefcase, Star, Send, Building2, Activity,
} from 'lucide-react'
import { JobGrid } from '../components/jobs/JobGrid'
import { useStore } from '../store/store'
import { api } from '../lib/api'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import clsx from 'clsx'

const STAT_COLOR_MAP: Record<string, { icon: string; text: string; bg: string; border: string }> = {
  navy:    { icon: 'text-navy',    text: 'text-navy',    bg: 'bg-navy-50',     border: 'border-navy-100' },
  gold:    { icon: 'text-gold',    text: 'text-gold',    bg: 'bg-gold/10',     border: 'border-gold/20' },
  emerald: { icon: 'text-emerald', text: 'text-emerald', bg: 'bg-emerald/10',  border: 'border-emerald/20' },
  azure:   { icon: 'text-azure',   text: 'text-azure',   bg: 'bg-azure/10',    border: 'border-azure/20' },
  amber:   { icon: 'text-amber',   text: 'text-amber',   bg: 'bg-amber/10',    border: 'border-amber/20' },
}

function StatCard({
  label, value, icon: Icon, color, subtext,
}: {
  label: string; value: number; icon: typeof Briefcase; color: string; subtext?: string
}) {
  const cls = STAT_COLOR_MAP[color] ?? STAT_COLOR_MAP.navy
  return (
    <div className={clsx('p-4 rounded-xl bg-white border shadow-card', cls.border)}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">{label}</span>
        <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center', cls.bg)}>
          <Icon size={15} className={cls.icon} />
        </div>
      </div>
      <p className={clsx('text-2xl font-bold tabular-nums font-serif', cls.text)}>{value.toLocaleString()}</p>
      {subtext && <p className="text-[11px] text-slate-400 mt-0.5">{subtext}</p>}
    </div>
  )
}

const CITY_COLORS = ['#0D1F3C', '#1565C0', '#B8860B', '#1E5C38', '#E65100']

function CompanyStatsPanel() {
  const { companyStats, setCompanyStats } = useStore()

  useEffect(() => {
    api.getCompanyStats().then(setCompanyStats).catch(() => {})
  }, [])

  if (!companyStats) return null

  const cityData = companyStats.by_city.slice(0, 5)

  return (
    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-card">
      <div className="flex items-center gap-2 mb-1">
        <Building2 size={14} className="text-navy" />
        <h3 className="section-title text-sm">Companies by City</h3>
        <span className="ml-auto text-[11px] text-slate-400 font-medium">{companyStats.total} total</span>
      </div>
      <div className="rule-gold mb-3" />
      <div className="flex items-center gap-4">
        <ResponsiveContainer width={80} height={80}>
          <PieChart>
            <Pie data={cityData} dataKey="count" cx="50%" cy="50%" outerRadius={38} innerRadius={22} strokeWidth={0}>
              {cityData.map((_, i) => <Cell key={i} fill={CITY_COLORS[i % CITY_COLORS.length]} />)}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 11 }}
              labelStyle={{ color: '#0D1F3C', fontWeight: 600 }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex-1 space-y-1.5">
          {cityData.map((c, i) => (
            <div key={c.city} className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: CITY_COLORS[i % CITY_COLORS.length] }} />
              <span className="text-[11px] text-slate-600 flex-1 truncate font-medium">{c.city}</span>
              <span className="text-[11px] font-bold text-navy tabular-nums">{c.count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] text-slate-400">Actively hiring</span>
        <span className="text-[11px] font-bold text-emerald">{companyStats.with_openings}</span>
      </div>
    </div>
  )
}

export function Dashboard() {
  const { jobStats, setJobStats } = useStore()

  useEffect(() => {
    api.getJobStats().then(setJobStats).catch(() => {})
    const t = setInterval(() => api.getJobStats().then(setJobStats).catch(() => {}), 30_000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="flex h-full gap-5 overflow-hidden">
      {/* Left: job list */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <JobGrid />
      </div>

      {/* Right: stats column */}
      <div className="w-64 shrink-0 flex flex-col gap-3 overflow-y-auto py-1">
        <StatCard label="Total Jobs" value={jobStats.total} icon={Briefcase} color="navy" />
        <StatCard label="New Today" value={jobStats.new} icon={Activity} color="gold" subtext="Unreviewed" />
        <StatCard label="High Match ≥70%" value={jobStats.high_match} icon={Star} color="emerald" subtext="AI scored" />
        <StatCard label="Applied" value={jobStats.applied} icon={Send} color="azure" subtext="Tracked" />
        <CompanyStatsPanel />
      </div>
    </div>
  )
}
