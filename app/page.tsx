'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { IRISProvider, useIRIS } from '@/lib/iris-context'
import { Sidebar } from '@/components/iris/Sidebar'
import { LiveStream } from '@/components/iris/LiveStream'
import { EvidenceBoard } from '@/components/iris/EvidenceBoard'
import { DeductionPath } from '@/components/iris/DeductionPath'
import { AuditLog } from '@/components/iris/AuditLog'
import { AnimatedNumber } from '@/components/iris/AnimatedNumber'

const screenLabels: Record<string, string> = {
  'live-stream':    'Live Stream & Analysis',
  'evidence-board': 'Evidence Board Matrix',
  'deduction-path': 'Deduction Path Analysis',
  'audit-log':      'Audit Log',
}

const screenDescriptions: Record<string, string> = {
  'live-stream':    'Real-time feed monitoring with behavioral inference.',
  'evidence-board': 'Bayesian belief distribution and candidate resolution.',
  'deduction-path': 'Auditable LR signal convergence timeline.',
  'audit-log':      'Immutable signed record of all resolved interviews.',
}

const screenTransition = {
  initial:  { opacity: 0, y: 10, filter: 'blur(4px)' },
  animate:  { opacity: 1, y: 0,  filter: 'blur(0px)' },
  exit:     { opacity: 0, y: -6, filter: 'blur(3px)' },
  transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] },
}

function TopBar() {
  const { state, activeScreen } = useIRIS()

  return (
    <header className="h-14 bg-[#111316] border-b border-[#424754] flex items-center justify-between px-6 shrink-0 z-30">
      <div className="flex items-center gap-4">
        {/* Mobile brand */}
        <div className="md:hidden flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-[#1e2023] flex items-center justify-center border border-[#424754]">
            <span className="material-symbols-outlined text-[#adc6ff] text-[16px]">monitor_heart</span>
          </div>
          <span className="font-semibold text-[14px] text-[#e2e2e6]">IRIS</span>
        </div>
        {/* Screen label — slides in on change */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScreen}
            className="hidden md:flex items-center gap-3"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.22 }}
          >
            <h1 className="font-semibold text-[15px] text-[#e2e2e6]">
              {screenLabels[activeScreen]}
            </h1>
            <span className="hidden lg:block text-[12px] text-[#8c909f]">
              {screenDescriptions[activeScreen]}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Right metrics */}
      <div className="flex items-center gap-3 md:gap-6">
        {/* Candidate status pill — derived from live identification engine */}
        {(() => {
          const topCandidate = state.participants.find((p) => p.isCandidate)
          const cs = state.candidateState
          const pillColor = cs === 'CONFIRMED'     ? '#adc6ff' :
                            cs === 'AMBIGUOUS'     ? '#ffb95f' :
                            cs === 'NAME_MISMATCH' ? '#ffb4ab' : '#8c909f'
          const label = topCandidate
            ? `${topCandidate.id}: ${topCandidate.displayName} / ${cs.replace('_', ' ')}`
            : cs.replace('_', ' ')
          return (
            <motion.div
              key={cs}
              className="hidden sm:flex items-center gap-2 px-3 py-1 border rounded"
              style={{ borderColor: `${pillColor}40`, backgroundColor: `${pillColor}08` }}
              animate={{ borderColor: [`${pillColor}40`, `${pillColor}80`, `${pillColor}40`] }}
              transition={{ duration: 2.5, repeat: Infinity }}
            >
              <motion.span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: pillColor, boxShadow: `0 0 6px ${pillColor}80` }}
                animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <span className="font-mono text-[11px]" style={{ color: pillColor }}>{label}</span>
            </motion.div>
          )
        })()}

        {/* Global confidence */}
        <div className="hidden md:flex flex-col items-end">
          <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">CONFIDENCE</span>
          <span className="font-mono text-[14px] font-bold text-[#ffb95f] tabular-nums lr-pulse">
            <AnimatedNumber value={state.globalConfidence} decimals={0} suffix="%" />
          </span>
        </div>

        {/* Recording time */}
        <div className="hidden md:flex flex-col items-end">
          <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">REC</span>
          <span className="font-mono text-[13px] text-[#ffb4ab] flex items-center gap-1">
            <motion.span
              className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab]"
              animate={{ scale: [1, 1.5, 1], opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            {state.recordingTime}
          </span>
        </div>
      </div>
    </header>
  )
}

function MobileBottomNav() {
  const { activeScreen, setActiveScreen } = useIRIS()
  const items = [
    { id: 'live-stream',    icon: 'videocam',    label: 'Stream' },
    { id: 'evidence-board', icon: 'grid_view',   label: 'Evidence' },
    { id: 'deduction-path', icon: 'account_tree',label: 'Path' },
    { id: 'audit-log',      icon: 'history',     label: 'Audit' },
  ]
  return (
    <nav className="md:hidden flex border-t border-[#424754] bg-[#1a1c1f] shrink-0">
      {items.map((item) => {
        const active = activeScreen === item.id
        return (
          <motion.button
            key={item.id}
            onClick={() => setActiveScreen(item.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-2 transition-colors ${active ? 'text-[#adc6ff]' : 'text-[#8c909f]'}`}
            whileTap={{ scale: 0.92 }}
          >
            <span
              className="material-symbols-outlined text-[22px]"
              style={active ? { fontVariationSettings: "'FILL' 1" } : {}}
            >
              {item.icon}
            </span>
            <span className="font-mono text-[9px] tracking-[0.06em] uppercase">{item.label}</span>
          </motion.button>
        )
      })}
    </nav>
  )
}

function AppContent() {
  const { activeScreen } = useIRIS()

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#111316]">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar />
        <div className="flex-1 overflow-hidden flex flex-col min-h-0 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScreen}
              className="absolute inset-0 flex flex-col"
              {...screenTransition}
            >
              {activeScreen === 'live-stream'    && <LiveStream />}
              {activeScreen === 'evidence-board' && <EvidenceBoard />}
              {activeScreen === 'deduction-path' && <DeductionPath />}
              {activeScreen === 'audit-log'      && <AuditLog />}
            </motion.div>
          </AnimatePresence>
        </div>
        <MobileBottomNav />
      </main>
    </div>
  )
}

export default function Page() {
  return (
    <IRISProvider>
      <AppContent />
    </IRISProvider>
  )
}
