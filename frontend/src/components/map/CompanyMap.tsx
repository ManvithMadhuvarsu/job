import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { api } from '../../lib/api'
import type { Company } from '../../types'

const ATS_COLORS: Record<string, string> = {
  greenhouse:      '#1E5C38',
  lever:           '#1565C0',
  ashby:           '#B8860B',
  smartrecruiters: '#E65100',
  workday:         '#0D1F3C',
}

const ATS_LABELS: Record<string, string> = {
  greenhouse: 'Greenhouse',
  lever: 'Lever',
  ashby: 'Ashby',
  smartrecruiters: 'SmartRec',
  workday: 'Workday',
}

function RecenterOnData({ companies }: { companies: Company[] }) {
  const map = useMap()
  useEffect(() => {
    if (companies.length > 0 && map) {
      map.invalidateSize()
    }
  }, [companies, map])
  return null
}

export function CompanyMap() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getCompanies({ limit: 2000 })
      .then((data) => setCompanies(data.companies ?? data))
      .catch(() => {})
      .finally(() => setLoading(false))

    const t = setInterval(() => {
      api.getCompanies({ limit: 2000 })
        .then((data) => setCompanies(data.companies ?? data))
        .catch(() => {})
    }, 60_000)
    return () => clearInterval(t)
  }, [])

  const activeCompanies = companies.filter((c) => c.open_jobs > 0)

  return (
    <div className="relative h-full w-full rounded-xl overflow-hidden border border-slate-200 shadow-card">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-50/80 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-navy/20 border-t-navy rounded-full animate-spin mx-auto mb-2" />
            <span className="text-xs text-slate-500 font-medium">Loading map…</span>
          </div>
        </div>
      )}

      <MapContainer
        center={[17.3850, 78.4867]}
        zoom={5}
        style={{ height: '100%', width: '100%' }}
        preferCanvas
      >
        {/* Carto Positron — clean light corporate tiles */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains="abcd"
          maxZoom={19}
        />
        <RecenterOnData companies={companies} />

        {companies.map((company) => {
          const color = ATS_COLORS[company.ats_platform] ?? '#64748B'
          const hasJobs = company.open_jobs > 0
          const radius = hasJobs
            ? Math.max(6, Math.min(22, 6 + company.open_jobs * 0.5))
            : 4

          return (
            <CircleMarker
              key={company.id}
              center={[company.lat, company.lng]}
              radius={radius}
              pathOptions={{
                color: hasJobs ? color : '#CBD5E1',
                fillColor: hasJobs ? color : '#F1F5F9',
                fillOpacity: hasJobs ? 0.82 : 0.45,
                weight: hasJobs ? 1.5 : 1,
              }}
            >
              <Popup>
                <div className="text-xs min-w-[168px]">
                  <p className="font-semibold text-navy text-sm mb-0.5">{company.name}</p>
                  <p className="text-slate-500 mb-2 text-[11px]">{company.city}</p>
                  <div className="flex items-center justify-between">
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                      style={{ background: color + '20', color }}
                    >
                      {ATS_LABELS[company.ats_platform] ?? company.ats_platform}
                    </span>
                    {hasJobs ? (
                      <span className="font-bold text-emerald text-[11px]">
                        {company.open_jobs} opening{company.open_jobs !== 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">No openings</span>
                    )}
                  </div>
                  {company.career_url && (
                    <a
                      href={company.career_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 block text-center text-[10px] py-1 rounded bg-navy text-white font-semibold hover:bg-navy-light transition-colors"
                    >
                      View Jobs →
                    </a>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          )
        })}
      </MapContainer>

      {/* ATS Legend */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/96 backdrop-blur-sm rounded-xl p-3 shadow-panel border border-slate-200">
        <p className="text-[9px] font-bold text-navy uppercase tracking-[0.12em] mb-2">ATS Platform</p>
        {Object.entries(ATS_LABELS).map(([key, label]) => (
          <div key={key} className="flex items-center gap-2 mb-1.5">
            <div className="w-3 h-3 rounded-full shrink-0" style={{ background: ATS_COLORS[key] }} />
            <span className="text-[10px] text-slate-600 font-medium">{label}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100">
          <div className="w-3 h-3 rounded-full bg-slate-200 border border-slate-300 shrink-0" />
          <span className="text-[10px] text-slate-400">No openings</span>
        </div>
      </div>

      {/* Stats */}
      <div className="absolute top-4 right-4 z-[1000] bg-white/96 backdrop-blur-sm rounded-xl px-4 py-3 shadow-panel border border-slate-200 text-right">
        <p className="text-[9px] text-slate-400 font-medium uppercase tracking-wide mb-1">Coverage</p>
        <p className="text-2xl font-bold text-navy">{companies.length.toLocaleString()}</p>
        <p className="text-[10px] text-slate-500 mb-2">companies tracked</p>
        <div className="pt-2 border-t border-slate-100">
          <p className="text-base font-bold text-emerald">{activeCompanies.length}</p>
          <p className="text-[10px] text-slate-400">actively hiring</p>
        </div>
      </div>
    </div>
  )
}
