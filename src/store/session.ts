import { create } from 'zustand'

export type FlowStep = 1 | 2 | 3 | 4 | 5

interface SessionState {
  step: FlowStep
  sessionId: string | null
  stringId: string | null
  promptText: string | null
  audioBlob: Blob | null

  setStep: (step: FlowStep) => void
  setSession: (id: string) => void
  setString: (id: string, text: string) => void
  setAudio: (blob: Blob | null) => void
  reset: () => void
}

const INITIAL: Pick<SessionState, 'step' | 'sessionId' | 'stringId' | 'promptText' | 'audioBlob'> = {
  step: 1,
  sessionId: null,
  stringId: null,
  promptText: null,
  audioBlob: null,
}

export const useSessionStore = create<SessionState>((set) => ({
  ...INITIAL,
  setStep: (step) => set({ step }),
  setSession: (id) => set({ sessionId: id }),
  setString: (id, text) => set({ stringId: id, promptText: text }),
  setAudio: (blob) => set({ audioBlob: blob }),
  reset: () => set(INITIAL),
}))
