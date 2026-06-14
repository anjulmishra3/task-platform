'use client'
import React, { useState, useRef } from 'react'
import { useSessionStore } from '@/store/session'

export default function Step1_TnCGate() {
  const [agreed, setAgreed] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  // videoPlaying = true once the video element fires 'canplay'
  const [videoPlaying, setVideoPlaying] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const { setStep, setSession } = useSessionStore()

  const startCamera = async () => {
    setError(null)
    setVideoPlaying(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream
      // Setting cameraReady mounts the <video> element. The useEffect below then
      // attaches the stream once the DOM node exists.
      setCameraReady(true)
    } catch {
      setError('Camera access is required. Please allow camera permissions and try again.')
    }
  }

  // Runs after React commits the <video> element to the DOM.
  // Safe to set srcObject here because videoRef.current is guaranteed non-null.
  React.useEffect(() => {
    if (!cameraReady || !videoRef.current || !streamRef.current) return
    videoRef.current.srcObject = streamRef.current
    videoRef.current.play().catch(() => {})
  }, [cameraReady])

  const handleCanPlay = () => {
    setVideoPlaying(true)
  }

  const captureAndProceed = async () => {
    if (!videoRef.current || !streamRef.current) return
    setUploading(true)
    setError(null)

    try {
      const video = videoRef.current
      const w = video.videoWidth || 640
      const h = video.videoHeight || 480

      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d')!.drawImage(video, 0, 0, w, h)

      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Capture failed — please retry.'))),
          'image/jpeg',
          0.92
        )
      )

      streamRef.current.getTracks().forEach((t) => t.stop())

      const form = new FormData()
      form.append('face_image', blob, 'face.jpg')

      const res = await fetch('/api/face/upload', { method: 'POST', body: form })
      if (!res.ok) throw new Error('Upload failed — please retry.')
      const { session_id } = await res.json()

      setSession(session_id)
      setStep(2)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Voice Data Platform</h1>
          <p className="text-gray-500 text-sm">Localized AI Model Training Initiative</p>
        </div>

        {/* DPDP Disclosure */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-3">
          <p className="text-amber-400 text-xs font-semibold uppercase tracking-wider">
            Legal Notice — DPDP Act, 2023
          </p>
          <div className="text-gray-300 text-sm leading-relaxed space-y-2.5 max-h-52 overflow-y-auto pr-1">
            <p>
              In accordance with India's <strong>Digital Personal Data Protection (DPDP) Act, 2023</strong>, you are
              hereby informed that this platform collects voice recordings and a one-time facial image solely for the
              purpose of training localized AI speech-recognition models.
            </p>
            <p>
              Your face image is stored in an isolated ephemeral processing bucket and is{' '}
              <strong>automatically and permanently deleted within 24 hours</strong> of session completion. It is
              never associated with, or stored alongside, your audio dataset.
            </p>
            <p>
              All voice data is anonymized prior to inclusion in any model training pipeline. Your participation is
              entirely voluntary. You may withdraw at any time before final submission by closing this page.
            </p>
            <p>
              You retain the right to request access to or deletion of any retained data by contacting the platform
              Data Principal Officer.
            </p>
          </div>
        </div>

        {/* Consent checkbox + camera gate */}
        {!cameraReady ? (
          <div className="space-y-4">
            <label className="flex items-start gap-3 cursor-pointer group select-none">
              <div className="shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="sr-only"
                />
                <div
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                    agreed ? 'bg-indigo-600 border-indigo-600' : 'border-gray-600 group-hover:border-gray-400'
                  }`}
                >
                  {agreed && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-sm text-gray-300 leading-snug">
                I authorize the collection and use of my anonymized voice and face parameters for localized AI model
                training, in accordance with the DPDP Act, 2023.
              </span>
            </label>

            <button
              onClick={startCamera}
              disabled={!agreed}
              className="w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98]"
            >
              Agree &amp; Activate Camera
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-gray-800">
              <video
                ref={videoRef}
                playsInline
                muted
                onCanPlay={handleCanPlay}
                className="w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
              <div className="absolute bottom-3 inset-x-0 flex justify-center pointer-events-none">
                <span className="bg-black/70 text-white text-xs px-3 py-1 rounded-full">
                  {videoPlaying ? 'Position your face in frame' : 'Starting camera…'}
                </span>
              </div>
            </div>

            <button
              onClick={captureAndProceed}
              disabled={!videoPlaying || uploading}
              className="w-full py-3 rounded-lg font-semibold text-sm transition-all bg-green-700 hover:bg-green-600 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Capturing & Uploading…' : 'Capture & Proceed'}
            </button>
          </div>
        )}

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg p-3 text-red-300 text-sm">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}
