import type {
  JobsResponse, Job, JobStats, Company, CompanyStats,
  MapPoint, AgentStatus, OllamaStatus, TailorResult,
} from '../types'

const BASE = '/api'

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`)
  if (!r.ok) throw new Error(`GET ${path} failed: ${r.status}`)
  return r.json()
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`POST ${path} failed: ${r.status}`)
  return r.json()
}

async function patch<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${BASE}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`PATCH ${path} failed: ${r.status}`)
  return r.json()
}

export const api = {
  // Jobs
  getJobs: (params: Record<string, string | number>) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))
    ).toString()
    return get<JobsResponse>(`/jobs?${qs}`)
  },
  getJobStats: () => get<JobStats>('/jobs/stats'),
  updateJobStatus: (id: number, status: Job['status']) =>
    patch<Job>(`/jobs/${id}/status`, { status }),

  // Companies
  getCompanies: () => get<{ companies: Company[] }>('/companies'),
  getMapData: () => get<{ points: MapPoint[] }>('/companies/map'),
  getCompanyStats: () => get<CompanyStats>('/companies/stats'),

  // Agents
  getAgentStatus: () => get<AgentStatus>('/agents/status'),
  triggerAgent: (name: string) => post<{ triggered: string }>(`/agents/trigger/${name}`, {}),
  getOllamaStatus: () => get<OllamaStatus>('/agents/ollama'),

  // Resume
  getProfile: () => get<Record<string, unknown>>('/resume/profile'),
  updateProfile: (profile: unknown) => post<{ saved: boolean }>('/resume/profile', profile),
  tailorResume: (jobTitle: string, company: string, description: string) =>
    post<TailorResult>('/resume/tailor', { job_title: jobTitle, company, description }),
}
