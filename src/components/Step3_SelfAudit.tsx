'use client'
import { useEffect, useState } from 'react'
import { useSessionStore } from '@/store/session'

export default function Step3_SelfAudit() {
  const { audioBlob, sessionId, stringId, setStep, setAudio } = useSessionStore()
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [hasListened, setHasListened] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!audioBlob) return
    const url = URL.createObjectURL(audioBlob)
    setAudioUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [audioBlob])

  const vote = async (passed: boolean) => {
    if (!passed) {
      // Force a re-record: discard the blob and go back
      setAudio(null)
      setStep(2)
      return
    }

    if (!audioBlob || !sessionId || !stringId) return
    setUploading(true)
    setError(null)

    try {
      const form = new FormData()
      form.append('audio', audioBlob, 'recording.wav')
      form.append('session_id', sessionId)
      form.append('string_id', stringId)

      const res = await fetch('/api/audio/upload', { method: 'POST', body: form })
      if (!res.ok) throw new Error('Upload failed — please retry.')
      setStep(4)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Step 3 of 5</p>
          <h1 className="text-xl font-bold">Review Your Recording</h1>
          <p className="text-gray-400 text-sm mt-1">You must listen before you can continue</p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
          <p className="text-gray-400 text-sm text-center">Listen to your submission:</p>
          <div className="bg-gray-800 rounded-lg p-4">
            <audio
              src={audioUrl ?? undefined}
              controls
              onEnded={() => setHasListened(true)}
              className="w-full"
              controlsList="nodownload nofullscreen"
            />
          </div>
          {!hasListened && (
            <p className="text-center text-amber-400 text-xs">
              The quality check unlocks after you listen to the full recording.
            </p>
          )}
        </div>

        {hasListened && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-5">
            <p className="text-white font-semibold text-center">
              Did you stumble, hesitate, or mispronounce any words?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => vote(false)}
                disabled={uploading}
                className="py-3 rounded-lg font-semibold text-sm border-2 border-red-700 text-red-400 hover:bg-red-950 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                Yes — Re-Record
              </button>
              <button
                onClick={() => vote(true)}
                disabled={uploading}
                className="py-3 rounded-lg font-semibold text-sm bg-green-700 hover:bg-green-600 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {uploading ? 'Uploading…' : 'No — Commit'}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg p-3 text-red-300 text-sm">{error}</div>
        )}
      </div>
    </div>
  )
}
