'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { useSessionStore } from '@/store/session'
import { encodeWav } from '@/lib/wav-encoder'

const SAMPLE_RATE = 48000
const MAX_MS = 30_000

export default function Step2_Recording() {
  const { sessionId, stringId, promptText, setString, setAudio, setStep } = useSessionStore()
  const [phase, setPhase] = useState<'loading' | 'idle' | 'recording'>('loading')
  const [elapsed, setElapsed] = useState(0)
  const [autoStopped, setAutoStopped] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ctxRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const samplesRef = useRef<Float32Array[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startMsRef = useRef(0)
  // Keep a stable ref to stopRecording so the interval callback captures it
  const stopRef = useRef<(auto: boolean) => void>(() => {})

  useEffect(() => {
    if (stringId) { setPhase('idle'); return }
    fetch('/api/strings')
      .then((r) => r.json())
      .then((d) => {
        setString(d.string_id, d.standard_text)
        setPhase('idle')
      })
      .catch(() => {
        setError('Could not load a prompt. Please refresh.')
        setPhase('idle')
      })
  }, [stringId, setString])

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    processorRef.current?.disconnect()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    ctxRef.current?.close()
    processorRef.current = null
    streamRef.current = null
    ctxRef.current = null
  }, [])

  const stopRecording = useCallback(
    (auto: boolean) => {
      cleanup()
      const chunks = samplesRef.current
      if (!chunks.length) { setPhase('idle'); return }

      const total = chunks.reduce((n, c) => n + c.length, 0)
      const merged = new Float32Array(total)
      let off = 0
      for (const c of chunks) { merged.set(c, off); off += c.length }

      const wav = encodeWav(merged, SAMPLE_RATE)
      setAudio(new Blob([wav], { type: 'audio/wav' }))
      if (auto) setAutoStopped(true)
      setPhase('idle')
      setStep(3)
    },
    [cleanup, setAudio, setStep]
  )

  useEffect(() => { stopRef.current = stopRecording }, [stopRecording])

  const startRecording = async () => {
    setError(null)
    setAutoStopped(false)
    samplesRef.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: SAMPLE_RATE,
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      streamRef.current = stream

      const ctx = new AudioContext({ sampleRate: SAMPLE_RATE })
      ctxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const processor = ctx.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      processor.onaudioprocess = (e) => {
        samplesRef.current.push(new Float32Array(e.inputBuffer.getChannelData(0)))
      }
      source.connect(processor)
      processor.connect(ctx.destination)

      startMsRef.current = Date.now()
      setElapsed(0)
      setPhase('recording')

      timerRef.current = setInterval(() => {
        const ms = Date.now() - startMsRef.current
        setElapsed(ms)
        if (ms >= MAX_MS) stopRef.current(true)
      }, 100)
    } catch {
      setError('Microphone access is required. Please allow it and retry.')
    }
  }

  const pct = Math.min((elapsed / MAX_MS) * 100, 100)
  const barColor = pct > 80 ? 'bg-red-500' : pct > 55 ? 'bg-amber-500' : 'bg-indigo-500'
  const fmt = (ms: number) => `${(ms / 1000).toFixed(1)}s`

  if (phase === 'loading') {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <p className="text-gray-500 animate-pulse">Loading prompt…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Step 2 of 5</p>
          <h1 className="text-xl font-bold">Voice Recording</h1>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-5">
          {/* Prompt — hidden until recording starts */}
          <div className="min-h-[80px] flex items-center justify-center">
            {phase === 'recording' && promptText ? (
              <div className="bg-gray-800 rounded-lg p-4 w-full text-center">
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Read this aloud:</p>
                <p className="text-white text-lg font-medium leading-relaxed">{promptText}</p>
              </div>
            ) : (
              <p className="text-gray-600 text-sm text-center">
                Press <strong>Start Recording</strong> — the prompt will appear once you begin.
              </p>
            )}
          </div>

          {/* Timer bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-gray-500">
              <span>{phase === 'recording' ? 'Recording…' : 'Ready'}</span>
              <span>{fmt(elapsed)} / 30.0s</span>
            </div>
            <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-100 ${barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {phase === 'recording' && (
            <div className="flex items-center justify-center gap-2">
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
              <span className="text-red-400 text-sm font-semibold tracking-wide">LIVE</span>
            </div>
          )}
        </div>

        {autoStopped && (
          <div className="bg-amber-950 border border-amber-800 rounded-lg p-3 text-amber-300 text-sm">
            Recording was automatically stopped at 30 seconds. Please re-record a shorter clip.
          </div>
        )}

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg p-3 text-red-300 text-sm">{error}</div>
        )}

        {phase === 'idle' && (
          <button
            onClick={startRecording}
            className="w-full py-3 rounded-lg font-semibold text-sm bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] transition-all"
          >
            {autoStopped ? 'Re-Record' : 'Start Recording'}
          </button>
        )}

        {phase === 'recording' && (
          <button
            onClick={() => stopRef.current(false)}
            className="w-full py-3 rounded-lg font-semibold text-sm bg-red-700 hover:bg-red-600 active:scale-[0.98] transition-all"
          >
            Stop Recording
          </button>
        )}
      </div>
    </div>
  )
}
