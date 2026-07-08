'use client'

import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useIRIS } from '@/lib/iris-context'
import { cn } from '@/lib/utils'
import { AnimatedNumber } from './AnimatedNumber'

const navItems = [
  { id: 'live-stream',    label: 'Live Stream',    icon: 'videocam' },
  { id: 'evidence-board', label: 'Evidence Board', icon: 'grid_view' },
  { id: 'deduction-path', label: 'Deduction Path', icon: 'account_tree' },
  { id: 'audit-log',      label: 'Audit Log',      icon: 'history' },
]

export function Sidebar() {
  const { activeScreen, setActiveScreen, state } = useIRIS()

  // Stable particle positions — computed once, not on every state tick
  const particles = useMemo(() =>
    Array.from({ length: 16 }, (_, i) => ({
      id: i,
      width: 1 + (i % 2),
      left: `${(i * 17) % 90 + 5}%`,
      top:  `${(i * 23) % 90 + 5}%`,
      duration: 2.5 + i * 0.3,
      delay: i * 0.2,
    }))
  , [])

  return (
    <nav
      className="hidden md:flex flex-col h-screen w-64 bg-[#1a1c1f] border-r border-[#424754] z-40 shrink-0 relative overflow-hidden"
      aria-label="IRIS navigation"
    >
      {/* Background particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {particles.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full bg-[#adc6ff]"
            style={{ width: p.width, height: p.width, left: p.left, top: p.top }}
            animate={{ opacity: [0.05, 0.3, 0.05] }}
            transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
          />
        ))}
      </div>

      {/* Brand */}
      <motion.div
        className="px-6 py-5 border-b border-[#424754] relative z-10"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-3">
          <motion.div
            className="w-8 h-8 rounded bg-[#1e2023] flex items-center justify-center border border-[#adc6ff]/30"
            whileHover={{ scale: 1.1, borderColor: 'rgba(173,198,255,0.6)' }}
            animate={{ boxShadow: ['0 0 0px transparent', '0 0 8px rgba(173,198,255,0.2)', '0 0 0px transparent'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span
              className="material-symbols-outlined text-[#adc6ff] text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              monitor_heart
            </span>
          </motion.div>
          <div>
            <div className="font-semibold text-[15px] text-[#e2e2e6] tracking-tight leading-none">IRIS Core</div>
            <div className="text-[10px] font-mono tracking-[0.1em] uppercase text-[#adc6ff] mt-1 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#adc6ff] inline-block iris-pulse" />
              V2.4 Active
            </div>
          </div>
        </div>

        {/* Live metrics ticker below brand */}
        <div className="mt-3 pt-3 border-t border-[#424754]/50 grid grid-cols-2 gap-2">
          <div className="flex flex-col">
            <span className="font-mono text-[8px] tracking-[0.12em] uppercase text-[#8c909f]">CONFIDENCE</span>
            <span className="font-mono text-[13px] text-[#ffb95f] font-bold tabular-nums">
              <AnimatedNumber value={state.globalConfidence} decimals={0} suffix="%" />
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-[8px] tracking-[0.12em] uppercase text-[#8c909f]">BPM</span>
            <span className="font-mono text-[13px] text-[#adc6ff] font-bold tabular-nums">
              <AnimatedNumber value={state.bpm} decimals={0} />
            </span>
          </div>
        </div>
      </motion.div>

      {/* Nav links */}
      <div className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto relative z-10">
        {navItems.map((item, idx) => {
          const active = activeScreen === item.id
          return (
            <motion.button
              key={item.id}
              onClick={() => setActiveScreen(item.id)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded text-left relative overflow-hidden border-l-2',
                active
                  ? 'text-[#adc6ff] border-[#adc6ff]'
                  : 'text-[#c2c6d6] hover:text-[#e2e2e6] border-transparent'
              )}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
            >
              {/* Active background pill */}
              {active && (
                <motion.div
                  layoutId="active-nav-bg"
                  className="absolute inset-0 bg-[#adc6ff]/10 rounded"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}

              <span
                className="material-symbols-outlined text-[20px] relative z-10"
                style={active ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {item.icon}
              </span>
              <span className="text-[11px] font-mono tracking-[0.08em] uppercase font-bold relative z-10">
                {item.label}
              </span>

              {/* Active indicator dot */}
              {active && (
                <motion.span
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-[#adc6ff] relative z-10"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  style={{ boxShadow: '0 0 6px rgba(173,198,255,0.8)' }}
                />
              )}
            </motion.button>
          )
        })}
      </div>

      {/* Export + Footer */}
      <motion.div
        className="p-4 border-t border-[#424754] relative z-10"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
      >
        <motion.button
          className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-[#adc6ff] text-[#002e6a] font-semibold text-[13px] rounded relative overflow-hidden"
          whileHover={{ scale: 1.02, boxShadow: '0 0 16px rgba(173,198,255,0.4)' }}
          whileTap={{ scale: 0.97 }}
        >
          {/* shimmer on hover */}
          <motion.div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.25) 50%, transparent 60%)' }}
            initial={{ x: '-100%' }}
            whileHover={{ x: '100%' }}
            transition={{ duration: 0.5 }}
          />
          <span className="material-symbols-outlined text-[18px] relative z-10">download</span>
          <span className="relative z-10">Export Case</span>
        </motion.button>

        <div className="mt-3 space-y-0.5">
          {[
            { icon: 'settings', label: 'Settings' },
            { icon: 'contact_support', label: 'Support' },
          ].map(({ icon, label }) => (
            <motion.button
              key={label}
              className="w-full flex items-center gap-3 px-3 py-2 rounded text-[#c2c6d6] hover:text-[#e2e2e6] hover:bg-white/5 transition-colors"
              whileHover={{ x: 2 }}
            >
              <span className="material-symbols-outlined text-[18px]">{icon}</span>
              <span className="text-[13px]">{label}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </nav>
  )
}
