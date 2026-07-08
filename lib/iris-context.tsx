'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createInitialState, IRISState, tickUpdate } from './iris-simulation'

interface IRISContextValue {
  state: IRISState
  activeScreen: string
  setActiveScreen: (screen: string) => void
}

const IRISContext = createContext<IRISContextValue | null>(null)

export function IRISProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<IRISState>(createInitialState)
  const [activeScreen, setActiveScreen] = useState('live-stream')
  const elapsedRef = useRef(0)

  useEffect(() => {
    const interval = setInterval(() => {
      elapsedRef.current += 1
      setState((prev) => tickUpdate(prev, elapsedRef.current))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <IRISContext.Provider value={{ state, activeScreen, setActiveScreen }}>
      {children}
    </IRISContext.Provider>
  )
}

export function useIRIS() {
  const ctx = useContext(IRISContext)
  if (!ctx) throw new Error('useIRIS must be used within IRISProvider')
  return ctx
}
