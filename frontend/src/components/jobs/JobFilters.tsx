import { Search, SlidersHorizontal, X, MapPin } from 'lucide-react'
import { useStore } from '../../store/store'
import clsx from 'clsx'

const LOCATIONS = ['Hyderabad', 'Bengaluru', 'Chennai', 'Visakhapatnam', 'Amaravati', 'Remote']
const STATUSES = [
  { value: '', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'saved', label: 'Saved' },
  { value: 'applied', label: 'Applied' },
]
const SCORE_FILTERS = [
  { value: 0, label: 'Any' },
  { value: 0.4, label: '≥40%' },
  { value: 0.6, label: '≥60%' },
  { value: 0.7, label: '≥70%' },
]

export function JobFilters() {
  const { activeFilters, setFilter } = useStore()

  return (
    <div className="flex flex-wrap gap-3 items-center p-4 bg-white border border-slate-200 rounded-xl mb-4 shadow-card">
      {/* Search */}
      <div className="relative flex-1 min-w-48">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search jobs, companies…"
          value={activeFilters.search ?? ''}
          onChange={(e) => setFilter('search', e.target.value || undefined)}
          className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-navy placeholder-slate-400 focus:outline-none focus:border-navy/40 focus:bg-white transition-colors"
        />
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            onClick={() => setFilter('status', s.value || undefined)}
            className={clsx(
              'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all',
              (activeFilters.status ?? '') === s.value
                ? 'bg-navy text-white shadow-sm'
                : 'text-slate-500 hover:text-navy',
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Score filter */}
      <div className="flex gap-1 items-center">
        <SlidersHorizontal size={12} className="text-slate-400" />
        <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
          {SCORE_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter('min_score', f.value || undefined)}
              className={clsx(
                'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all',
                (activeFilters.min_score ?? 0) === f.value
                  ? 'bg-gold text-white shadow-sm'
                  : 'text-slate-500 hover:text-gold',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Location pills */}
      <div className="flex flex-wrap gap-1">
        <MapPin size={11} className="text-slate-400 self-center" />
        {LOCATIONS.map((loc) => (
          <button
            key={loc}
            onClick={() => setFilter('location', activeFilters.location === loc ? undefined : loc)}
            className={clsx(
              'px-2 py-1 rounded-md text-[10px] font-semibold transition-all border',
              activeFilters.location === loc
                ? 'bg-navy text-white border-navy'
                : 'text-slate-500 border-slate-200 hover:border-navy/40 hover:text-navy bg-white',
            )}
          >
            {loc}
          </button>
        ))}
      </div>

      {/* Clear */}
      {Object.keys(activeFilters).length > 0 && (
        <button
          onClick={() => {
            setFilter('search', undefined)
            setFilter('status', undefined)
            setFilter('min_score', undefined)
            setFilter('location', undefined)
          }}
          className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-crimson text-[11px] hover:bg-crimson/10 transition-colors border border-crimson/20"
        >
          <X size={12} /> Clear
        </button>
      )}
    </div>
  )
}
