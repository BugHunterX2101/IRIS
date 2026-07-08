'use client'

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { useIRIS } from '@/lib/iris-context'
import { AnimatedNumber } from './AnimatedNumber'

// ── Animated progress bar with glow trail ────────────────────────────────────
function TierBar({ progress, color }: { progress: number; color: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: false })

  return (
    <div ref={ref} className="w-full h-2 bg-[#111316] rounded-full overflow-hidden relative">
      <motion.div
        className="h-full rounded-full relative"
        initial={{ width: '0%' }}
        animate={{ width: inView ? `${Math.min(100, progress)}%` : '0%' }}
        transition={{ duration: 1.0, ease: [0.34, 1.56, 0.64, 1] }}
        style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}80` }}
      />
      {/* trailing particle */}
      <motion.div
        className="absolute top-0 h-full w-3 rounded-full"
        initial={{ left: '0%' }}
        animate={{ left: inView ? `${Math.min(98, progress)}%` : '0%' }}
        transition={{ duration: 1.0, ease: [0.34, 1.56, 0.64, 1] }}
        style={{ background: `radial-gradient(circle, ${color}, transparent)`, opacity: 0.8 }}
      />
    </div>
  )
}

// ── Tier node card ─────────────────────────────────────────────────────────────
interface TierNodeProps {
  tier: number
  title: string
  timeSuffix: string
  signal: string
  lr: number
  lrColor: string
  progress: number
  barColor: string
  note: string
  isActive?: boolean
  delay?: number
}

function TierNode({
  tier, title, timeSuffix, signal, lr, lrColor, progress, barColor, note, isActive, delay = 0
}: TierNodeProps) {
  const isT3 = tier === 3

  return (
    <motion.div
      className="relative group"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.34, 1.56, 0.64, 1] }}
    >
      {/* Timeline dot with animated ping */}
      <div
        className="absolute -left-[29px] top-1 w-3 h-3 rounded-full bg-[#111316] border-2 z-10"
        style={{ borderColor: lrColor }}
      >
        {isActive && (
          <>
            <motion.div
              className="absolute inset-[-4px] rounded-full border"
              style={{ borderColor: lrColor }}
              animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{ backgroundColor: lrColor }}
              animate={{ scale: [0.4, 0.8, 0.4] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          </>
        )}
      </div>

      {/* Card */}
      <motion.div
        className="overflow-hidden"
        whileHover={{
          rotateX: -1.5,
          scale: 1.008,
          boxShadow: `0 8px 24px rgba(0,0,0,0.4), 0 0 16px ${lrColor}20`,
        }}
        transition={{ duration: 0.2 }}
        style={{ transformStyle: 'preserve-3d', perspective: 1000 }}
      >
        <div className="flex items-center justify-between mb-2">
          <h5 className="font-semibold text-[13px] text-[#e2e2e6]">{title}</h5>
          <span className="font-mono text-[10px] text-[#8c909f]">{timeSuffix}</span>
        </div>

        <div
          className={`bg-[#282a2d] border border-[#424754] rounded p-4 ${isT3 ? 'border-l-4' : ''}`}
          style={isT3 ? { borderLeftColor: '#adc6ff' } : {}}
        >
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono text-[12px] text-[#e2e2e6]">{signal}</span>
            <motion.span
              className="font-mono text-[12px] font-bold lr-pulse tabular-nums"
              style={{ color: lrColor }}
              key={lr}
              initial={{ scale: 1.3, opacity: 0.5 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35 }}
            >
              +LR <AnimatedNumber value={lr} decimals={1} />
            </motion.span>
          </div>
          <TierBar progress={progress} color={barColor} />
          <p className="font-body text-[12px] text-[#8c909f] mt-3 leading-relaxed">{note}</p>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── LR counter with 3D flip number ──────────────────────────────────────────
function LRCounter({ value }: { value: number }) {
  return (
    <motion.div
      className="flex flex-col items-center justify-center py-6 relative"
      key={Math.floor(value)}
    >
      {/* Background ring */}
      <svg className="absolute w-32 h-32 -rotate-90 opacity-25" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="42" fill="none" stroke="#424754" strokeWidth="3" />
        <motion.circle
          cx="50" cy="50" r="42"
          fill="none" stroke="#adc6ff" strokeWidth="3"
          strokeDasharray="264"
          strokeLinecap="round"
          animate={{ strokeDashoffset: 264 - (value / 30) * 264 }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>

      <motion.span
        className="text-[44px] font-bold text-[#e2e2e6] leading-none mb-1 tabular-nums lr-pulse"
        key={value.toFixed(1)}
        initial={{ scale: 0.85, opacity: 0.5 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      >
        +<AnimatedNumber value={value} decimals={1} />
      </motion.span>
      <span className="font-mono text-[11px] text-[#8c909f]">Cumulative LR</span>
    </motion.div>
  )
}

// ── Main export ───────────────────────────────────────────────────────────────
export function DeductionPath() {
  const { state } = useIRIS()

  const t1Progress = (state.tier1LR / 8)  * 100
  const t2Progress = (state.tier2LR / 8)  * 60
  const t3Progress = (state.tier3LR / 20) * 100

  return (
    <div className="flex-1 overflow-y-auto p-6">
      {/* Context header */}
      <motion.div
        className="mb-7 border-l-2 border-[#adc6ff] pl-4 relative"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Animated border glow */}
        <motion.div
          className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#adc6ff]"
          animate={{ boxShadow: ['0 0 0px transparent', '0 0 8px #adc6ff', '0 0 0px transparent'] }}
          transition={{ duration: 2, repeat: Infinity }}
        />

        <div className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#adc6ff] mb-2">
          EXPLAINABILITY REPORT
        </div>
        <h1 className="text-[28px] font-bold text-[#e2e2e6] leading-tight mb-2">Deduction Path Analysis</h1>
        <p className="text-[13px] text-[#8c909f] max-w-3xl leading-relaxed">
          Auditable timeline of signal convergence for the current candidate. Displays Likelihood Ratio (LR)
          contributions across Tier 1, 2, and 3 vectors leading to high-confidence identity resolution.
        </p>
          <div className="flex items-center gap-3 mt-4 flex-wrap">
          <motion.div
            className="flex items-center gap-2 px-2 py-1 bg-[#adc6ff]/10 border border-[#adc6ff]/30 rounded"
            animate={{ borderColor: ['rgba(173,198,255,0.3)', 'rgba(173,198,255,0.7)', 'rgba(173,198,255,0.3)'] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <div className="w-2 h-2 rounded-full bg-[#adc6ff]" style={{ boxShadow: '0 0 8px rgba(173,198,255,0.4)' }} />
            <span className="font-mono text-[11px] text-[#adc6ff]">
              CONFIDENCE: <AnimatedNumber value={state.resolutionConfidence} decimals={1} suffix="%" />
            </span>
          </motion.div>
          {/* Req 1/2/3/4/5: dynamic status derived from engine */}
          <motion.div
            key={state.candidateState}
            className="flex items-center px-2 py-1 rounded border font-mono text-[11px]"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              borderColor: state.candidateState === 'CONFIRMED'     ? 'rgba(173,198,255,0.4)' :
                           state.candidateState === 'AMBIGUOUS'     ? 'rgba(255,185,95,0.4)'  :
                           state.candidateState === 'NAME_MISMATCH' ? 'rgba(255,180,171,0.4)' :
                           'rgba(66,71,84,1)',
              color:       state.candidateState === 'CONFIRMED'     ? '#adc6ff' :
                           state.candidateState === 'AMBIGUOUS'     ? '#ffb95f' :
                           state.candidateState === 'NAME_MISMATCH' ? '#ffb4ab' :
                           '#8c909f',
              backgroundColor: state.candidateState === 'CONFIRMED' ? 'rgba(173,198,255,0.06)' : 'transparent',
            }}
          >
            STATUS: {state.candidateState.replace('_', ' ')}
          </motion.div>
        </div>
      </motion.div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Signal convergence timeline — 8 cols */}
        <motion.div
          className="xl:col-span-8 bg-[#1e2023] border border-[#424754] rounded-lg p-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h4 className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754] pb-3 mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px]">account_tree</span>
            SIGNAL CONVERGENCE TIMELINE
          </h4>

          {/* Timeline container */}
          <div className="relative pl-8">
            {/* Vertical track */}
            <div className="absolute left-[15px] top-4 bottom-4 w-px bg-[#424754]">
              {/* Animated fill */}
              <motion.div
                className="absolute top-0 left-0 w-full bg-[#adc6ff]/40"
                initial={{ height: '0%' }}
                animate={{ height: '100%' }}
                transition={{ duration: 2, ease: 'easeInOut', delay: 0.5 }}
              />
            </div>

            <div className="space-y-10">
              <TierNode
                tier={1} title="Tier 1: Behavioral Baseline" timeSuffix="T-MINUS 12H"
                signal={state.tier1Signal} lr={state.tier1LR} lrColor="#adc6ff"
                progress={t1Progress} barColor="#adc6ff" note={state.tier1Note}
                delay={0.2}
              />
              <TierNode
                tier={2} title="Tier 2: Temporal Anomaly" timeSuffix="T-MINUS 2H"
                signal={state.tier2Signal} lr={state.tier2LR} lrColor="#ffb95f"
                progress={t2Progress} barColor="#ffb95f" note={state.tier2Note}
                delay={0.4}
              />
              <TierNode
                tier={3} title="Tier 3: Identity Verification" timeSuffix="T-MINUS 0M"
                signal={state.tier3Signal} lr={state.tier3LR} lrColor="#adc6ff"
                progress={t3Progress} barColor="#adc6ff" note={state.tier3Note}
                isActive delay={0.6}
              />
            </div>
          </div>
        </motion.div>

        {/* Right panel — 4 cols */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* LR Summary with animated counter */}
          <motion.div
            className="bg-[#1e2023] border border-[#424754] rounded-lg p-5"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
          >
            <h4 className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754] pb-3 mb-4">
              LR SUMMARY
            </h4>
            <LRCounter value={state.cumulativeLR} />

            <div className="space-y-2 border-t border-[#424754] pt-4">
              {[
                { label: 'Behavioral (T1)', value: state.tier1LR, color: '#c2c6d6' },
                { label: 'Temporal (T2)',   value: state.tier2LR, color: '#c2c6d6' },
                { label: 'Identity (T3)',   value: state.tier3LR, color: '#adc6ff', bold: true },
              ].map(({ label, value, color, bold }) => (
                <motion.div
                  key={label}
                  className="flex justify-between items-center hover:bg-white/5 p-1.5 rounded transition-colors"
                  whileHover={{ x: 2 }}
                >
                  <span className="text-[13px] text-[#8c909f]">{label}</span>
                  <motion.span
                    className="font-mono text-[13px] tabular-nums"
                    style={{ color, fontWeight: bold ? 700 : 400 }}
                    key={value.toFixed(1)}
                    initial={{ scale: 1.2, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AnimatedNumber value={value} decimals={1} />
                  </motion.span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Investigator actions */}
          <motion.div
            className="bg-[#1e2023] border border-[#424754] rounded-lg p-5 flex-1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
          >
            <h4 className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754] pb-3 mb-4">
              INVESTIGATOR ACTIONS
            </h4>
            <div className="space-y-2">
              {[
                { icon: 'fact_check', label: 'Verify Manually', hoverColor: '#adc6ff' },
                { icon: 'flag',       label: 'Escalate Alert',  hoverColor: '#ffb95f' },
              ].map(({ icon, label, hoverColor }) => (
                <motion.button
                  key={label}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-transparent border border-[#424754] rounded text-[#e2e2e6] text-[13px] font-semibold transition-colors"
                  whileHover={{
                    borderColor: hoverColor,
                    backgroundColor: `${hoverColor}10`,
                    scale: 1.01,
                    boxShadow: `0 0 12px ${hoverColor}25`,
                  }}
                  whileTap={{ scale: 0.97 }}
                >
                  <span className="material-symbols-outlined text-[18px]">{icon}</span>
                  {label}
                </motion.button>
              ))}
            </div>

            {/* Resolution note */}
            <div className="mt-5 pt-4 border-t border-[#424754]">
              <motion.div
                className="flex items-start gap-3 bg-[#282a2d] p-3 rounded border border-[#424754]"
                whileHover={{ borderColor: '#ffb95f50' }}
              >
                <span className="material-symbols-outlined text-[#ffb95f] text-[20px] mt-0.5 shrink-0">info</span>
                <div>
                  <span className="font-semibold text-[12px] text-[#e2e2e6] block mb-1">Resolution Note</span>
                  <span className="text-[12px] text-[#8c909f] leading-relaxed">{state.resolutionNote}</span>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
