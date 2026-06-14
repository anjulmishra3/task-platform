'use client'
import { useEffect, useState } from 'react'
import { useSessionStore } from '@/store/session'

interface PeerData {
  peer_session_id: string
  audio_url: string
  prompt_text: string
}

export default function Step4_PeerVerification() {
  const { sessionId, setStep } = useSessionStore()
  const [peer, setPeer] = useState<PeerData | null>(null)
  const [loading, setLoading] = useState(true)
  const [noPeer, setNoPeer] = useState(false)
  const [hasListened, setHasListened] = useState(false)
  const [textMatches, setTextMatches] = useState<boolean | null>(null)
  const [audioIsClear, setAudioIsClear] = useState<boolean | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/peer?session_id=${sessionId}`)
      .then(async (r) => {
        if (r.status === 404) { setNoPeer(true); return }
        if (!r.ok) throw new Error('Failed to load peer audio.')
        setPeer(await r.json())
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [sessionId])

  const submit = async () => {
    if (textMatches === null || audioIsClear === null || !peer) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/peer/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewer_session_id: sessionId,
          target_session_id: peer.peer_session_id,
          text_matches_audio: textMatches,
          audio_is_clear: audioIsClear,
        }),
      })
      if (!res.ok) throw new Error('Submission failed — please retry.')
      setStep(5)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.')
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <p className="text-gray-500 animate-pulse">Fetching peer audio…</p>
      </div>
    )
  }

  if (noPeer) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-lg text-center space-y-5">
          <p className="text-gray-400">No peer submissions are available for verification yet.</p>
          <button
            onClick={() => setStep(5)}
            className="px-6 py-3 rounded-lg font-semibold text-sm bg-indigo-600 hover:bg-indigo-500 transition-all"
          >
            Continue to Profile
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Step 4 of 5</p>
          <h1 className="text-xl font-bold">Peer Verification</h1>
          <p className="text-gray-400 text-sm mt-1">Help verify another contributor's recording</p>
        </div>

        {peer && (
          <>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Expected text:</p>
                <div className="bg-gray-800 rounded-lg p-4">
                  <p className="text-white font-medium leading-relaxed">{peer.prompt_text}</p>
                </div>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Audio clip:</p>
                <div className="bg-gray-800 rounded-lg p-4">
                  <audio
                    src={peer.audio_url}
                    controls
                    onEnded={() => setHasListened(true)}
                    className="w-full"
                    controlsList="nodownload"
                  />
                </div>
              </div>
              {!hasListened && (
                <p className="text-amber-400 text-xs text-center">
                  Listen to the full clip to unlock the verification form.
                </p>
              )}
            </div>

            {hasListened && (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-6">
                <BinaryQuestion
                  n={1}
                  text="Does the audio clip perfectly match the displayed text?"
                  value={textMatches}
                  onChange={setTextMatches}
                />
                <BinaryQuestion
                  n={2}
                  text="Is the sound clear and free of loud background noise?"
                  value={audioIsClear}
                  onChange={setAudioIsClear}
                />

                <button
                  onClick={submit}
                  disabled={textMatches === null || audioIsClear === null || submitting}
                  className="w-full py-3 rounded-lg font-semibold text-sm bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
                >
                  {submitting ? 'Submitting…' : 'Submit Verification'}
                </button>
              </div>
            )}
          </>
        )}

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg p-3 text-red-300 text-sm">{error}</div>
        )}
      </div>
    </div>
  )
}

function BinaryQuestion({
  n, text, value, onChange,
}: {
  n: number
  text: string
  value: boolean | null
  onChange: (v: boolean) => void
}) {
  return (
    <div className="space-y-3">
      <p className="text-white text-sm font-medium">
        {n}. {text}
      </p>
      <div className="flex gap-3">
        {([true, false] as const).map((v) => (
          <button
            key={String(v)}
            onClick={() => onChange(v)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border-2 transition-all ${
              value === v
                ? v
                  ? 'border-green-500 bg-green-950 text-green-300'
                  : 'border-red-500 bg-red-950 text-red-300'
                : 'border-gray-700 text-gray-400 hover:border-gray-500'
            }`}
          >
            {v ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
    </div>
  )
}
