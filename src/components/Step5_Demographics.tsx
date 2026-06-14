'use client'
import { useState } from 'react'
import { useSessionStore } from '@/store/session'
import {
  INDIAN_LANGUAGES,
  INDIAN_STATES_DISTRICTS,
  AGE_BRACKETS,
  GENDER_OPTIONS,
} from '@/lib/constants'

interface FormState {
  mother_tongue: string
  native_state: string
  native_district: string
  age_bracket: string
  gender: string
}

const EMPTY: FormState = {
  mother_tongue: '',
  native_state: '',
  native_district: '',
  age_bracket: '',
  gender: '',
}

export default function Step5_Demographics() {
  const { sessionId } = useSessionStore()
  const [form, setForm] = useState<FormState>(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof FormState>(key: K, value: string) =>
    setForm((f) => ({ ...f, [key]: value, ...(key === 'native_state' ? { native_district: '' } : {}) }))

  const complete = Object.values(form).every((v) => v !== '')

  const submit = async () => {
    if (!complete) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/demographics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, ...form }),
      })
      if (!res.ok) throw new Error('Failed to save profile — please retry.')
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.')
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-lg text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-green-950 border-2 border-green-600 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">Session Complete</h1>
            <p className="text-gray-400 text-sm leading-relaxed max-w-sm mx-auto">
              Your voice recording has been submitted and will be reviewed as part of our localized AI training
              pipeline. Thank you for contributing.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Step 5 of 5</p>
          <h1 className="text-xl font-bold">Your Profile</h1>
          <p className="text-gray-400 text-sm mt-1">Help us accurately categorize your contribution</p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-5">
          <SelectField
            label="Primary Spoken Language / Mother Tongue"
            value={form.mother_tongue}
            onChange={(v) => set('mother_tongue', v)}
            options={INDIAN_LANGUAGES}
          />
          <SelectField
            label="Native State / Union Territory"
            value={form.native_state}
            onChange={(v) => set('native_state', v)}
            options={Object.keys(INDIAN_STATES_DISTRICTS).sort()}
          />
          {form.native_state && (
            <SelectField
              label="Native District"
              value={form.native_district}
              onChange={(v) => set('native_district', v)}
              options={INDIAN_STATES_DISTRICTS[form.native_state] ?? []}
            />
          )}
          <SelectField
            label="Age Group"
            value={form.age_bracket}
            onChange={(v) => set('age_bracket', v)}
            options={AGE_BRACKETS}
          />

          <div className="space-y-2">
            <p className="text-gray-400 text-xs uppercase tracking-wider">Self-Identified Gender</p>
            <div className="grid grid-cols-2 gap-2">
              {GENDER_OPTIONS.map((g) => (
                <button
                  key={g}
                  onClick={() => set('gender', g)}
                  className={`py-2.5 rounded-lg text-sm font-medium border-2 transition-all ${
                    form.gender === g
                      ? 'border-indigo-500 bg-indigo-950 text-indigo-300'
                      : 'border-gray-700 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={submit}
          disabled={!complete || submitting}
          className="w-full py-3 rounded-lg font-semibold text-sm bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
        >
          {submitting ? 'Saving…' : 'Complete Session'}
        </button>

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg p-3 text-red-300 text-sm">{error}</div>
        )}
      </div>
    </div>
  )
}

function SelectField({
  label, value, onChange, options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <div className="space-y-2">
      <label className="text-gray-400 text-xs uppercase tracking-wider">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm appearance-none focus:outline-none focus:border-indigo-500 transition-colors"
      >
        <option value="">Select…</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  )
}
