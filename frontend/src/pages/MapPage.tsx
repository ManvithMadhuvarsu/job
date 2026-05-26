import { CompanyMap } from '../components/map/CompanyMap'

export function MapPage() {
  return (
    <div className="flex flex-col h-full gap-4">
      <div className="shrink-0">
        <h2 className="text-sm font-serif font-semibold text-navy">Interactive Company Map</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Real-time visualization of {''} all tracked companies · Circle size = number of open positions
        </p>
      </div>
      <div className="flex-1 min-h-0">
        <CompanyMap />
      </div>
    </div>
  )
}
