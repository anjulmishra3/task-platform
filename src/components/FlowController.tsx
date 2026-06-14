'use client'
import { useSessionStore } from '@/store/session'
import Step1_TnCGate from './Step1_TnCGate'
import Step2_Recording from './Step2_Recording'
import Step3_SelfAudit from './Step3_SelfAudit'
import Step4_PeerVerification from './Step4_PeerVerification'
import Step5_Demographics from './Step5_Demographics'

const STEP_LABELS = [
  'Consent',
  'Record',
  'Review',
  'Verify Peer',
  'Profile',
]

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-gray-950/80 backdrop-blur border-b border-gray-800">
      <div className="max-w-lg mx-auto px-4 py-2 flex items-center justify-between">
        {STEP_LABELS.map((label, i) => {
          const n = i + 1
          const done = current > n
          const active = current === n
          return (
            <div key={n} className="flex items-center gap-1.5">
              <div
                className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center transition-colors ${
                  done
                    ? 'bg-green-600 text-white'
                    : active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-800 text-gray-500'
                }`}
              >
                {done ? '✓' : n}
              </div>
              <span
                className={`text-[11px] hidden sm:block transition-colors ${
                  active ? 'text-white' : done ? 'text-green-500' : 'text-gray-600'
                }`}
              >
                {label}
              </span>
              {i < STEP_LABELS.length - 1 && (
                <div className={`w-4 h-px ml-1 ${done ? 'bg-green-700' : 'bg-gray-800'}`} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function FlowController() {
  const { step } = useSessionStore()

  return (
    <>
      <StepIndicator current={step} />
      <div className="pt-10">
        {step === 1 && <Step1_TnCGate />}
        {step === 2 && <Step2_Recording />}
        {step === 3 && <Step3_SelfAudit />}
        {step === 4 && <Step4_PeerVerification />}
        {step === 5 && <Step5_Demographics />}
      </div>
    </>
  )
}
