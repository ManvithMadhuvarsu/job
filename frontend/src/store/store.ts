import { create } from 'zustand'
import type { Job, JobStats, Company, CompanyStats, AgentState, OllamaStatus, MapPoint } from '../types'

interface AppStore {
  // Jobs
  jobs: Job[]
  jobStats: JobStats
  totalJobs: number
  jobsPage: number
  jobsLoading: boolean
  setJobs: (jobs: Job[], total: number) => void
  setJobStats: (stats: JobStats) => void
  setJobsPage: (page: number) => void
  setJobsLoading: (v: boolean) => void
  updateJobStatus: (id: number, status: Job['status']) => void
  prependJob: (job: Partial<Job>) => void

  // Companies
  companies: Company[]
  mapPoints: MapPoint[]
  companyStats: CompanyStats | null
  setCompanies: (cs: Company[]) => void
  setMapPoints: (pts: MapPoint[]) => void
  setCompanyStats: (s: CompanyStats) => void

  // Agents
  agents: Record<string, AgentState>
  ollamaStatus: OllamaStatus | null
  setAgents: (a: Record<string, AgentState>) => void
  setOllamaStatus: (s: OllamaStatus) => void

  // UI
  sidebarOpen: boolean
  activeFilters: { status?: string; min_score?: number; location?: string; search?: string }
  setSidebarOpen: (v: boolean) => void
  setFilter: (key: string, val: string | number | undefined) => void

  // WS
  wsConnected: boolean
  lastEvent: string
  setWsConnected: (v: boolean) => void
  setLastEvent: (e: string) => void
}

export const useStore = create<AppStore>((set) => ({
  // Jobs
  jobs: [],
  jobStats: { total: 0, new: 0, applied: 0, saved: 0, high_match: 0 },
  totalJobs: 0,
  jobsPage: 1,
  jobsLoading: false,
  setJobs: (jobs, total) => set({ jobs, totalJobs: total }),
  setJobStats: (jobStats) => set({ jobStats }),
  setJobsPage: (jobsPage) => set({ jobsPage }),
  setJobsLoading: (jobsLoading) => set({ jobsLoading }),
  updateJobStatus: (id, status) =>
    set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, status } : j)) })),
  prependJob: (job) =>
    set((s) => ({
      jobs: [job as Job, ...s.jobs].slice(0, 100),
      totalJobs: s.totalJobs + 1,
    })),

  // Companies
  companies: [],
  mapPoints: [],
  companyStats: null,
  setCompanies: (companies) => set({ companies }),
  setMapPoints: (mapPoints) => set({ mapPoints }),
  setCompanyStats: (companyStats) => set({ companyStats }),

  // Agents
  agents: {},
  ollamaStatus: null,
  setAgents: (agents) => set({ agents }),
  setOllamaStatus: (ollamaStatus) => set({ ollamaStatus }),

  // UI
  sidebarOpen: true,
  activeFilters: {},
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setFilter: (key, val) =>
    set((s) => ({ activeFilters: { ...s.activeFilters, [key]: val } })),

  // WS
  wsConnected: false,
  lastEvent: '',
  setWsConnected: (wsConnected) => set({ wsConnected }),
  setLastEvent: (lastEvent) => set({ lastEvent }),
}))
