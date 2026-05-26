import { AgentMonitor } from '../components/agents/AgentMonitor'

export function AgentsPage() {
  return (
    <div className="flex flex-col gap-4 overflow-y-auto">
      <div>
        <h2 className="text-sm font-serif font-semibold text-navy">Agent Monitor</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Real-time status of all AI agents · Powered by local Ollama LLMs
        </p>
      </div>
      <AgentMonitor />
    </div>
  )
}
