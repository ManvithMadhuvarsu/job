import { useEffect, useState } from 'react'
import { Save, User, Cpu, Plus, X } from 'lucide-react'
import { api } from '../../lib/api'
import clsx from 'clsx'

interface Profile {
  name: string
  email: string
  phone: string
  linkedin: string
  github: string
  summary: string
  skills: string[]
  experience_years: number
  preferred_salary_range: string
}

const INPUT_CLS = 'w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-navy placeholder-slate-400 focus:outline-none focus:border-navy/40 focus:ring-1 focus:ring-navy/10 transition-colors'
const LABEL_CLS = 'block text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider'

export function ResumePanel() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [newSkill, setNewSkill] = useState('')

  useEffect(() => {
    api.getProfile().then((p) => setProfile(p as Profile)).catch(() => {})
  }, [])

  const save = async () => {
    if (!profile) return
    setSaving(true)
    try {
      await api.updateProfile(profile)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  const addSkill = () => {
    if (!newSkill.trim() || !profile) return
    setProfile({ ...profile, skills: [...profile.skills, newSkill.trim()] })
    setNewSkill('')
  }

  const removeSkill = (skill: string) => {
    if (!profile) return
    setProfile({ ...profile, skills: profile.skills.filter((s) => s !== skill) })
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-6 h-6 border-2 border-navy/20 border-t-navy rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy-50 flex items-center justify-center">
            <User size={19} className="text-navy" />
          </div>
          <div>
            <h2 className="text-sm font-serif font-semibold text-navy">Candidate Profile</h2>
            <p className="text-xs text-slate-400">Drives job matching and resume tailoring</p>
          </div>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className={clsx(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-sm',
            saved
              ? 'bg-emerald/10 text-emerald border border-emerald/30'
              : 'bg-navy text-white hover:bg-navy-light',
            saving && 'opacity-50',
          )}
        >
          <Save size={14} />
          {saved ? 'Saved!' : saving ? 'Saving…' : 'Save Profile'}
        </button>
      </div>

      <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-card space-y-5">
        {/* Basic info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {([
            ['name', 'Full Name'],
            ['email', 'Email'],
            ['phone', 'Phone'],
            ['linkedin', 'LinkedIn URL'],
            ['github', 'GitHub URL'],
            ['preferred_salary_range', 'Preferred Salary'],
          ] as [keyof Profile, string][]).map(([key, label]) => (
            <div key={key}>
              <label className={LABEL_CLS}>{label}</label>
              <input
                type="text"
                value={(profile[key] as string) ?? ''}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          ))}

          <div>
            <label className={LABEL_CLS}>Years of Experience</label>
            <input
              type="number"
              min={0} max={20}
              value={profile.experience_years}
              onChange={(e) => setProfile({ ...profile, experience_years: Number(e.target.value) })}
              className={INPUT_CLS}
            />
          </div>
        </div>

        {/* Summary */}
        <div>
          <label className={LABEL_CLS}>Professional Summary</label>
          <textarea
            rows={3}
            value={profile.summary}
            onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
            className={clsx(INPUT_CLS, 'resize-none')}
          />
        </div>

        {/* Skills */}
        <div>
          <label className={clsx(LABEL_CLS, 'flex items-center gap-2 mb-2')}>
            <Cpu size={11} />
            Skills <span className="text-slate-400 normal-case font-medium">({profile.skills.length})</span>
          </label>
          <div className="flex flex-wrap gap-1.5 mb-3 p-3 bg-slate-50 rounded-lg border border-slate-100 min-h-[48px]">
            {profile.skills.map((skill) => (
              <span
                key={skill}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-navy-muted text-navy text-[11px] font-medium group border border-navy/10"
              >
                {skill}
                <button
                  onClick={() => removeSkill(skill)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-navy/50 hover:text-crimson"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add a skill…"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addSkill()}
              className={INPUT_CLS}
            />
            <button
              onClick={addSkill}
              className="px-3 py-2 rounded-lg bg-navy text-white hover:bg-navy-light transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
