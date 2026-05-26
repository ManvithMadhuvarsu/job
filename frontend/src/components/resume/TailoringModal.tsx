import { useState } from 'react'
import { X, Loader2, Copy, Download, CheckCircle, AlertTriangle, Sparkles } from 'lucide-react'
import { api } from '../../lib/api'
import type { Job, TailorResult } from '../../types'
import clsx from 'clsx'

interface Props {
  job: Job
  onClose: () => void
}

export function TailoringModal({ job, onClose }: Props) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<TailorResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState<'summary' | 'latex' | 'gaps'>('summary')

  const tailor = async () => {
    setLoading(true)
    try {
      const r = await api.tailorResume(job.title, job.company, job.summary ?? job.title)
      setResult(r)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const copyLatex = async () => {
    if (!result) return
    await navigator.clipboard.writeText(result.latex)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadLatex = () => {
    if (!result) return
    const blob = new Blob([result.latex], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `resume_${job.company.replace(/\s+/g, '_')}_${job.title.replace(/\s+/g, '_')}.tex`
    a.click()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/40 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={16} className="text-gold" />
              <h2 className="text-sm font-serif font-semibold text-navy">AI Resume Tailor</h2>
            </div>
            <p className="text-xs text-slate-400">
              {job.title} · <span className="text-navy font-medium">{job.company}</span>
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-crimson hover:bg-crimson/10 transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!result ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-4">
                <Sparkles size={28} className="text-gold" />
              </div>
              <h3 className="text-sm font-serif font-semibold text-navy mb-2">Ready to tailor your resume</h3>
              <p className="text-xs text-slate-400 mb-6 max-w-sm mx-auto leading-relaxed">
                Ollama will analyze job requirements and generate a customized LaTeX resume with ATS-optimized content.
              </p>
              <button
                onClick={tailor}
                disabled={loading}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy text-white font-semibold text-sm hover:bg-navy-light disabled:opacity-50 transition-all shadow-sm"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {loading ? 'Generating…' : 'Generate Tailored Resume'}
              </button>
            </div>
          ) : (
            <>
              {/* Tabs */}
              <div className="flex gap-1 mb-4 bg-slate-100 p-1 rounded-lg">
                {(['summary', 'latex', 'gaps'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={clsx(
                      'flex-1 py-1.5 rounded-md text-xs font-semibold transition-all',
                      tab === t ? 'bg-navy text-white shadow-sm' : 'text-slate-500 hover:text-navy',
                    )}
                  >
                    {t === 'gaps' ? 'Skill Gaps' : t === 'latex' ? 'LaTeX' : 'Summary'}
                  </button>
                ))}
              </div>

              {tab === 'summary' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-navy-50 border border-navy-100">
                    <p className="text-xs text-navy font-semibold mb-2">Tailored Professional Summary</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{result.tailored_summary}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold mb-2 uppercase tracking-wide">Matched Keywords</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.matched_keywords.map((k) => (
                        <span key={k} className="px-2 py-0.5 rounded-full bg-navy-muted text-navy text-[11px] font-semibold border border-navy/10">{k}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'latex' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-slate-400">LaTeX source — compile with pdflatex</p>
                    <div className="flex gap-2">
                      <button onClick={copyLatex} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs hover:text-navy transition-colors border border-slate-200">
                        {copied ? <CheckCircle size={12} className="text-emerald" /> : <Copy size={12} />}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                      <button onClick={downloadLatex} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-light transition-colors">
                        <Download size={12} />
                        Download .tex
                      </button>
                    </div>
                  </div>
                  <pre className="text-[10px] font-mono text-slate-700 bg-slate-50 rounded-lg p-4 overflow-x-auto max-h-64 border border-slate-200">
                    {result.latex}
                  </pre>
                </div>
              )}

              {tab === 'gaps' && (
                <div>
                  {result.skill_gaps.length === 0 ? (
                    <div className="flex items-center gap-2 p-4 rounded-xl bg-emerald/10 border border-emerald/20">
                      <CheckCircle size={16} className="text-emerald" />
                      <p className="text-sm text-emerald font-semibold">No significant skill gaps detected!</p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <AlertTriangle size={14} className="text-amber" />
                        <p className="text-xs text-amber font-semibold">Skills to develop or highlight:</p>
                      </div>
                      <div className="space-y-2">
                        {result.skill_gaps.map((gap, i) => (
                          <div key={i} className="flex items-center gap-2 p-3 rounded-lg bg-amber/5 border border-amber/20">
                            <span className="text-amber text-xs font-bold">{i + 1}.</span>
                            <span className="text-sm text-slate-700">{gap}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
