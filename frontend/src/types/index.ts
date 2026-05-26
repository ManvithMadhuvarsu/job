export interface Job {
  id: number
  external_id: string
  title: string
  company: string
  company_slug: string
  location: string
  lat: number | null
  lng: number | null
  url: string
  salary: string | null
  yoe_required: string | null
  summary: string | null
  ats_platform: string
  match_score: number
  match_reasons: string[]
  status: 'new' | 'saved' | 'applied' | 'rejected'
  posted_at: string | null
  discovered_at: string
}

export interface Company {
  id: number
  slug: string
  name: string
  ats_platform: string
  city: string
  lat: number
  lng: number
  career_url: string | null
  open_jobs: number
  last_scanned: string | null
}

export interface MapPoint {
  slug: string
  name: string
  city: string
  lat: number
  lng: number
  open_jobs: number
  ats_platform: string
}

export interface AgentState {
  name: string
  status: 'idle' | 'running' | 'error'
  last_run: string | null
  last_error: string
  runs: number
  jobs_found: number
}

export interface AgentStatus {
  agents: Record<string, AgentState>
}

export interface JobStats {
  total: number
  new: number
  applied: number
  saved: number
  high_match: number
}

export interface CompanyStats {
  total: number
  with_openings: number
  by_city: { city: string; count: number }[]
  by_ats: { platform: string; count: number }[]
}

export interface OllamaStatus {
  reachable: boolean
  models: string[]
  gen_model: string
  gen_ready?: boolean
  embed_model: string
  embed_ready?: boolean
}

export interface TailorResult {
  latex: string
  tailored_summary: string
  matched_keywords: string[]
  skill_gaps: string[]
  job_title: string
  company: string
}

export interface WsMessage {
  type: string
  payload: unknown
  timestamp: string
}

export interface JobsResponse {
  total: number
  page: number
  page_size: number
  jobs: Job[]
}
