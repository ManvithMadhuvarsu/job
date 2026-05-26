import { ResumePanel } from '../components/resume/ResumePanel'

export function ResumePage() {
  return (
    <div className="overflow-y-auto">
      <div className="mb-4">
        <h2 className="text-sm font-serif font-semibold text-navy">Resume AI</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Manage your candidate profile · Tailor your resume for any job using local Llama
        </p>
      </div>
      <ResumePanel />
    </div>
  )
}
