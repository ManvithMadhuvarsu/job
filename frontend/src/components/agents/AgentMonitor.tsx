import { useEffect } from 'react'
import {
  Bot, RefreshCw, CheckCircle, AlertCircle,
  Search, Map, Cpu, FileText, Wifi, WifiOff, Linkedin,
} from 'lucide-react'
import { useStore } from '../../store/store'
import { api } from '../../lib/api'
import clsx from 'clsx'
import { formatDistanceToNow } from 'date-fns'
import type { AgentState } from '../../types'

const AGENT_META: Record<string, { icon: typeof Bot; label: string; description: string; color: string }> = {
  company_discovery: {
    icon: Map,
    label: 'Company Discovery',
    description: 'Seeds registry from ATS databases + Overpass OSM API',
    color: 'navy',
  },
  job_searcher: {
    icon: Search,
    label: 'ATS Job Searcher',
    description: 'Continuously polls Greenhouse, Lever, Ashby, SmartRecruiters, Workday',
    color: 'emerald',
  },
  job_matcher: {
    icon: Cpu,
    label: 'Job Matcher',
    description: 'Scores jobs via Ollama embeddings + keyword profile matching',
    color: 'azure',
  },
  linkedin_searcher: {
    icon: Linkedin,
    label: 'LinkedIn Searcher',
    description: 'Fetches recent postings matching skills & YOE — strict filter',
    color: 'azure',
  },
  resume_tailor: {
    icon: FileText,
    label: 'Resume Tailor',
    description: 'Generates ATS-optimized LaTeX resume per job on request',
    color: 'gold',
  },
}

const STATUS_STYLES: Record<string, string> = {
  running: 'bg-gold/10 text-gold border-gold/30',
  idle:    'bg-emerald/10 text-emerald border-emerald/30',
  error:   'bg-crimson/10 text-crimson border-crimson/30',
}

function StatusBadge({ status }: { status: AgentState['status'] }) {
  return (
    <span className={clsx('flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border', STATUS_STYLES[status] ?? STATUS_STYLES.idle)}>
      {status === 'running' && <RefreshCw size={10} className="animate-spin" />}
      {status === 'idle' && <CheckCircle size={10} />}
      {status === 'error' && <AlertCircle size={10} />}
      {status.toUpperCase()}
    </span>
  )
}

const ICON_BG: Record<string, string> = {
  navy:    'bg-navy-50 text-navy',
  emerald: 'bg-emerald/10 text-emerald',
  azure:   'bg-azure/10 text-azure',
  gold:    'bg-gold/10 text-gold',
}

function AgentCard({ name, agent }: { name: string; agent: AgentState }) {
  const meta = AGENT_META[name] ?? { icon: Bot, label: name, description: '', color: 'navy' }
  const Icon = meta.icon

  const triggerAgent = async () => {
    try { await api.triggerAgent(name) } catch {}
  }

  return (
    <div className={clsx(
      'p-5 rounded-xl border bg-white transition-all duration-300 shadow-card',
      agent.status === 'running' ? 'border-gold/30 ring-1 ring-gold/20' : 'border-slate-200',
      agent.status === 'error' && 'border-crimson/30 ring-1 ring-crimson/10',
    )}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', ICON_BG[meta.color] ?? ICON_BG.navy)}>
            <Icon size={19} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-navy">{meta.label}</h3>
            <p className="text-[11px] text-slate-400 max-w-[220px]">{meta.description}</p>
          </div>
        </div>
        <StatusBadge status={agent.status} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-3 pt-3 border-t border-slate-100">
        <StatCell label="Runs" value={agent.runs} color="text-navy" />
        <StatCell label="Jobs Found" value={agent.jobs_found} color="text-emerald" />
        <StatCell
          label="Last Run"
          value={agent.last_run ? formatDistanceToNow(new Date(agent.last_run), { addSuffix: true }) : '—'}
          color="text-slate-400"
          small
        />
      </div>

      {/* Error */}
      {agent.last_error && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-crimson/5 border border-crimson/20">
          <p className="text-[11px] text-crimson font-mono truncate">{agent.last_error}</p>
        </div>
      )}

      {/* Trigger */}
      <button
        onClick={triggerAgent}
        disabled={agent.status === 'running'}
        className={clsx(
          'w-full py-2 rounded-lg text-xs font-semibold transition-all',
          agent.status === 'running'
            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
            : 'bg-navy text-white hover:bg-navy-light shadow-sm',
        )}
      >
        {agent.status === 'running' ? 'Running…' : 'Run Now'}
      </button>
    </div>
  )
}

function StatCell({ label, value, color, small }: { label: string; value: string | number; color: string; small?: boolean }) {
  return (
    <div className="text-center">
      <p className={clsx('font-bold', small ? 'text-[11px]' : 'text-lg tabular-nums', color)}>{value}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  )
}

function OllamaPanel() {
  const { ollamaStatus, setOllamaStatus } = useStore()

  useEffect(() => {
    api.getOllamaStatus().then(setOllamaStatus).catch(() => {})
    const t = setInterval(() => api.getOllamaStatus().then(setOllamaStatus).catch(() => {}), 15_000)
    return () => clearInterval(t)
  }, [])

  if (!ollamaStatus) return null
  const { reachable, models, gen_model, embed_model, gen_ready, embed_ready } = ollamaStatus

  return (
    <div className={clsx(
      'p-5 rounded-xl border bg-white shadow-card',
      reachable ? 'border-emerald/30' : 'border-crimson/20',
    )}>
      <div className="flex items-center gap-3 mb-4">
        {reachable ? (
          <Wifi size={18} className="text-emerald" />
        ) : (
          <WifiOff size={18} className="text-crimson" />
        )}
        <div>
          <h3 className="text-sm font-semibold text-navy">Ollama Local AI</h3>
          <p className="text-[11px] text-slate-400 font-mono">localhost:11434</p>
        </div>
        <span className={clsx(
          'ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold border',
          reachable ? 'bg-emerald/10 text-emerald border-emerald/30' : 'bg-crimson/10 text-crimson border-crimson/30',
        )}>
          {reachable ? 'ONLINE' : 'OFFLINE'}
        </span>
      </div>

      {reachable && (
        <>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <ModelChip label="Generation" model={gen_model} ready={gen_ready ?? false} />
            <ModelChip label="Embeddings" model={embed_model} ready={embed_ready ?? false} />
          </div>
          {models.length > 0 && (
            <div>
              <p className="text-[10px] text-slate-400 mb-1.5 font-semibold tracking-wide uppercase">Loaded Models</p>
              <div className="flex flex-wrap gap-1">
                {models.map((m) => (
                  <span key={m} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono border border-slate-200">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function ModelChip({ label, model, ready }: { label: string; model: string; ready: boolean }) {
  return (
    <div className={clsx('p-2.5 rounded-lg border', ready ? 'border-emerald/30 bg-emerald/5' : 'border-crimson/20 bg-crimson/5')}>
      <p className="text-[10px] text-slate-400 mb-0.5">{label}</p>
      <p className="text-[11px] font-mono text-navy truncate">{model}</p>
      <p className={clsx('text-[10px] font-semibold mt-0.5', ready ? 'text-emerald' : 'text-crimson')}>
        {ready ? '✓ Ready' : '✗ Not loaded'}
      </p>
    </div>
  )
}

export function AgentMonitor() {
  const { agents, setAgents } = useStore()

  useEffect(() => {
    api.getAgentStatus()
      .then((d) => setAgents(d.agents))
      .catch(() => {})
  }, [])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.entries(agents).map(([name, state]) => (
          <AgentCard key={name} name={name} agent={state} />
        ))}
      </div>
      <OllamaPanel />
    </div>
  )
}
