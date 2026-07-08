'use client'

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { useIRIS } from '@/lib/iris-context'
import { IngestionLog, LogLevel } from '@/lib/iris-simulation'
import { cn } from '@/lib/utils'
import { AnimatedNumber } from './AnimatedNumber'

// ── Log level badge ──────────────────────────────────────────────────────────
function LogLevelBadge({ level }: { level: LogLevel }) {
  const colors: Record<LogLevel, string> = {
    INFO:  'text-[#adc6ff]',
    WARN:  'text-[#ffb95f]',
    TRACE: 'text-[#8c909f]',
    ERROR: 'text-[#ffb4ab]',
  }
  return (
    <span className={cn('font-mono text-[10px] tracking-[0.05em] shrink-0', colors[level])}>
      {level}
    </span>
  )
}

// ── Animated belief bar ──────────────────────────────────────────────────────
function BeliefBar({ value, color = '#adc6ff', delay = 0 }: { value: number; color?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: false })

  return (
    <div ref={ref} className="w-full h-1.5 bg-[#282a2d] rounded-full overflow-hidden mt-2">
      <motion.div
        className="h-full rounded-full"
        initial={{ width: '0%' }}
        animate={{ width: inView ? `${Math.min(100, value)}%` : '0%' }}
        transition={{ duration: 0.8, ease: [0.34, 1.56, 0.64, 1], delay }}
        style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}55` }}
      />
    </div>
  )
}

// ── Floating particles ──────────────────────────────────────────────────────
function ParticleField() {
  const particles = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 1 + Math.random() * 2,
    duration: 2 + Math.random() * 3,
    delay: Math.random() * 3,
  }))

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-[#adc6ff]"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
          animate={{ opacity: [0.08, 0.6, 0.08], scale: [1, 1.5, 1] }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
        />
      ))}
    </div>
  )
}

// ── Bayesian bar with animated glow fill ────────────────────────────────────
function BayesianBar({ progress }: { progress: number }) {
  return (
    <div className="border border-[#424754] rounded p-3 bg-[#1e2023] relative overflow-hidden">
      <div className="flex justify-between items-center mb-2">
        <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">
          BAYESIAN INFERENCE ALIGNMENT
        </span>
        <motion.span
          className="font-mono text-[11px] text-[#adc6ff]"
          animate={{ opacity: [1, 0.4, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        >
          CALCULATING...
        </motion.span>
      </div>
      <div className="w-full h-2 bg-[#333538] rounded-full overflow-hidden relative">
        <motion.div
          className="h-full rounded-full"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          style={{
            backgroundColor: '#adc6ff',
            boxShadow: '0 0 12px #adc6ff, 0 0 4px #adc6ff',
          }}
        />
        {/* trailing shimmer */}
        <motion.div
          className="absolute top-0 h-full w-8 rounded-full"
          animate={{ left: [`${progress - 6}%`, `${progress}%`] }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(173,198,255,0.7), transparent)',
          }}
        />
      </div>
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
export function EvidenceBoard() {
  const { state } = useIRIS()
  // During BOOTSTRAPPING, no participant is flagged yet — fall back to the highest-confidence one
  const candidate = state.participants.find((p) => p.isCandidate)
    ?? [...state.participants].sort((a, b) => b.confidence - a.confidence)[0]
  const alternatives = state.participants.filter((p) => p.id !== candidate.id)

  const barData = [0.04, 0.08, 0.14, candidate.confidence / 100, 0.07, 0.03]

  return (
    <div className="flex-1 overflow-y-auto p-6 grid-bg relative">
      <ParticleField />

      {/* Page header */}
      <motion.div
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 relative z-10"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h1 className="text-[28px] font-bold text-[#e2e2e6] tracking-tight leading-none mb-1 glitch">
            Evidence Board Matrix
          </h1>
          <p className="text-[13px] text-[#8c909f]">Real-time Bayesian inference and entity resolution cluster.</p>
        </div>
        <div className="flex gap-3">
          {[
            { label: 'GLOBAL ENTROPY', value: state.globalEntropy, decimals: 3, suffix: ' nats ▼', color: '#ffb95f' },
            { label: 'RESOLUTION CONFIDENCE', value: state.resolutionConfidence, decimals: 1, suffix: '%', color: '#adc6ff' },
          ].map(({ label, value, decimals, suffix, color }) => (
            <motion.div
              key={label}
              className="bg-[#1e2023]/80 backdrop-blur-sm border border-[#424754] px-3 py-2 rounded flex flex-col items-end hover:border-[#adc6ff]/30 transition-colors"
              whileHover={{ scale: 1.02, y: -1 }}
            >
              <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] mb-0.5">{label}</span>
              <span className="font-mono text-[13px]" style={{ color, textShadow: `0 0 8px ${color}55` }}>
                <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
              </span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Bento grid */}
      <div className="grid grid-cols-12 gap-4 relative z-10">
        {/* Confirmed candidate — 8 cols */}
        <motion.div
          className="col-span-12 lg:col-span-8 bg-[#282a2d] border border-[#adc6ff] rounded-lg overflow-hidden glow-blue-strong relative"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.34, 1.56, 0.64, 1] }}
          whileHover={{ boxShadow: '0 0 24px rgba(173,198,255,0.3), 0 0 48px rgba(173,198,255,0.1)' }}
        >
          {/* Holographic shimmer */}
          <div className="absolute inset-0 holo pointer-events-none rounded-lg" />

          <div className="px-4 py-3 border-b border-[#adc6ff]/30 bg-[#adc6ff]/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <motion.span
                className="material-symbols-outlined text-[#adc6ff] text-[22px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              >
                verified_user
              </motion.span>
              <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#adc6ff]"
                style={{ textShadow: '0 0 8px rgba(173,198,255,0.4)' }}>
                CONFIRMED CANDIDATE
              </span>
            </div>
            <motion.span
              className="font-mono text-[12px] text-[#adc6ff] bg-[#adc6ff]/10 px-2 py-0.5 rounded border border-[#adc6ff]/20"
              animate={{ boxShadow: ['0 0 0px transparent', '0 0 8px rgba(173,198,255,0.3)', '0 0 0px transparent'] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              ID: {candidate.id}
            </motion.span>
          </div>

          <div className="p-5 flex flex-col sm:flex-row gap-5 relative z-10">
            {/* Image with 3D tilt */}
            <motion.div
              className="w-44 h-44 shrink-0 relative rounded border border-[#424754] overflow-hidden"
              whileHover={{ rotateY: 8, rotateX: -4, scale: 1.03 }}
              transition={{ duration: 0.3 }}
              style={{ transformStyle: 'preserve-3d', perspective: 800 }}
            >
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAmV4ZhR93TkHeB53N_xHfd8r2dEfWs0WJ-AdMjaIfIr2lU-upjVL8t5MHeQvm_CQz2irOo9BpAIjHtFIk-BmuNIrwi6mLDFCDxrRm9rQ83reO8r1GagZaGcJqP2JnvYqeixkbCDb0pxGBoJKyUpo0SKdy-Myi6kag9XnpOb2BIXz0h_BBgqvfxJga0zW2LFbytynOzS-N6spWbfW8LMFwqYVwnHDvSWoje97NJLevlsLTx0X7p-HN4"
                alt="MacBook Pro candidate device"
                className="w-full h-full object-cover grayscale opacity-80 mix-blend-luminosity"
              />
              <div className="absolute inset-0 border-4 border-[#adc6ff]/15 pointer-events-none" />
              <motion.div
                className="absolute top-2 right-2 w-2.5 h-2.5 bg-[#adc6ff] rounded-full"
                animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                style={{ boxShadow: '0 0 8px rgba(173,198,255,0.8)' }}
              />
              {/* Corner brackets */}
              {['top-0 left-0', 'top-0 right-0 rotate-90', 'bottom-0 right-0 rotate-180', 'bottom-0 left-0 -rotate-90'].map((pos, i) => (
                <div key={i} className={`absolute ${pos} w-5 h-5 border-t-2 border-l-2 border-[#adc6ff]/40 pointer-events-none`} />
              ))}
            </motion.div>

            {/* Info */}
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <h2 className="text-[22px] font-bold text-[#e2e2e6] leading-tight mb-1 truncate">
                  {candidate.displayName}
                </h2>
                <p className="font-mono text-[11px] text-[#8c909f] mb-4">
                  MAC: 00:1A:2B:3C:4D:5E | IP: 192.168.1.104
                </p>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <motion.div
                    className="border-l-2 border-[#adc6ff]/50 pl-3"
                    whileHover={{ borderLeftColor: '#adc6ff', scale: 1.02 }}
                  >
                    <div className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">BELIEF SCORE</div>
                    <div className="font-mono text-[20px] text-[#adc6ff] font-bold lr-pulse tabular-nums">
                      <AnimatedNumber value={candidate.confidence} decimals={1} suffix="%" />
                    </div>
                  </motion.div>
                  <div className="border-l-2 border-[#424754] pl-3">
                    <div className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">LAST SEEN</div>
                    <div className="font-mono text-[15px] text-[#e2e2e6]">{candidate.lastSeen}</div>
                  </div>
                </div>
              </div>
              <BayesianBar progress={state.bayesianProgress} />
            </div>
          </div>
        </motion.div>

        {/* Right column — 4 cols */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          {/* Belief distribution chart */}
          <motion.div
            className="bg-[#1e2023] border border-[#424754] rounded-lg p-4 flex flex-col"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h4 className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754]/50 pb-2 mb-3">
              BELIEF DISTRIBUTION
            </h4>
            <div className="relative border-b border-l border-[#424754] flex items-end p-2 gap-1 h-28">
              {barData.map((v, i) => {
                const isMain = i === 3
                return (
                  <div key={i} className="flex-1 relative flex items-end justify-center">
                    <motion.div
                      className="w-full rounded-t-sm"
                      initial={{ height: 0 }}
                      animate={{ height: `${v * 100}%` }}
                      transition={{ duration: 0.9, ease: [0.34, 1.56, 0.64, 1], delay: i * 0.07 }}
                      style={{
                        backgroundColor: isMain ? '#adc6ff' : '#464950',
                        boxShadow: isMain ? '0 0 8px rgba(173,198,255,0.4)' : undefined,
                      }}
                    />
                    {isMain && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 font-mono text-[10px] text-[#adc6ff]">
                        P3
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] text-[#8c909f]">
              <span>Prior</span>
              <span>Posterior</span>
            </div>
          </motion.div>

          {/* Real-time ingestion log */}
          <motion.div
            className="bg-[#1e2023] border border-[#424754] rounded-lg p-4 flex-1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <h4 className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754]/50 pb-2 mb-2 flex items-center gap-1.5">
              REAL-TIME INGESTION
              <motion.span
                className="w-1.5 h-1.5 rounded-full bg-[#adc6ff] inline-block ml-1"
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
            </h4>
            <div className="space-y-1.5 overflow-hidden max-h-40">
              <motion.div layout className="space-y-1.5">
                {state.ingestionLogs.slice(0, 6).map((log, i) => (
                  <motion.div
                    key={log.id}
                    className="flex items-start gap-2"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.04 }}
                  >
                    <LogLevelBadge level={log.level} />
                    <span className="font-mono text-[10px] text-[#8c909f] leading-tight line-clamp-1">{log.message}</span>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Req 5: Ambiguity report */}
        {state.ambiguityReport.active && (
          <motion.div
            className="col-span-12 flex items-start gap-3 px-4 py-3 rounded border border-[#ffb95f]/30 bg-[#ffb95f]/05 relative z-10"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className="material-symbols-outlined text-[#ffb95f] text-[20px] mt-0.5 shrink-0">warning</span>
            <div>
              <div className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#ffb95f] mb-0.5">
                AMBIGUOUS IDENTIFICATION
              </div>
              <p className="text-[12px] text-[#e2e2e6]">
                {state.ambiguityReport.participant1Id} and {state.ambiguityReport.participant2Id} are within{' '}
                <strong>{state.ambiguityReport.delta.toFixed(1)}%</strong> confidence.{' '}
                {state.ambiguityReport.resolutionStrategy}
              </p>
            </div>
          </motion.div>
        )}

        {/* Req 6: Identification rationale (full signal breakdown) */}
        {state.identificationRationale.length > 0 && (
          <motion.div
            className="col-span-12 bg-[#1e2023] border border-[#424754] rounded-lg p-4 relative z-10"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <h4 className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754] pb-2 mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[14px]">psychology</span>
              IDENTIFICATION RATIONALE — WHY THIS CANDIDATE?
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {state.identificationRationale.map((sig, i) => {
                const isPositive = sig.lrContribution >= 0
                const color = sig.tier === 1 ? '#adc6ff' : sig.tier === 2 ? '#ffb95f' : '#adc6ff'
                return (
                  <motion.div
                    key={sig.label}
                    className="bg-[#282a2d] border border-[#424754] rounded p-3"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ borderColor: `${color}60`, scale: 1.01 }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[10px] tracking-[0.06em] uppercase text-[#e2e2e6]">{sig.label}</span>
                      <span
                        className="font-mono text-[11px] font-bold shrink-0"
                        style={{ color: isPositive ? color : '#ffb4ab' }}
                      >
                        {isPositive ? '+' : ''}{sig.lrContribution.toFixed(1)} LR
                      </span>
                    </div>
                    <div className="font-mono text-[9px] text-[#8c909f] mb-2 uppercase tracking-wider">
                      Source: {sig.source}
                    </div>
                    <p className="text-[11px] text-[#8c909f] leading-relaxed">{sig.detail}</p>
                    <BeliefBar
                      value={Math.min(100, Math.abs(sig.lrContribution / 8 * 100))}
                      color={isPositive ? color : '#ffb4ab'}
                      delay={i * 0.05}
                    />
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* Req 3 & 4: warnings row */}
        {(state.nameMismatchWarning || state.missingInfoWarnings.length > 0) && (
          <motion.div
            className="col-span-12 grid grid-cols-1 md:grid-cols-2 gap-3 relative z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            {state.nameMismatchWarning && (
              <div className="flex items-start gap-2 px-3 py-2 rounded border border-[#ffb4ab]/30 bg-[#ffb4ab]/05 font-mono text-[11px] text-[#ffb4ab]">
                <span className="material-symbols-outlined text-[15px] mt-0.5 shrink-0">person_alert</span>
                <span>{state.nameMismatchWarning}</span>
              </div>
            )}
            {state.missingInfoWarnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 px-3 py-2 rounded border border-[#ffb95f]/30 bg-[#ffb95f]/05 font-mono text-[11px] text-[#ffb95f]">
                <span className="material-symbols-outlined text-[15px] mt-0.5 shrink-0">info</span>
                <span>{w}</span>
              </div>
            ))}
          </motion.div>
        )}

        {/* Alternative hypotheses */}
        <div className="col-span-12">
          <h3 className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] mb-3">
            ALTERNATIVE HYPOTHESES
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {alternatives.map((p, i) => {
              const dotColor = p.rejected ? '#8c909f' : p.confidence > 10 ? '#ffb95f' : '#464950'
              return (
                <motion.div
                  key={p.id}
                  className="bg-[#1a1c1f] border border-[#424754] rounded p-4 flex flex-col hover:bg-[#1e2023] transition-colors relative overflow-hidden"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                  whileHover={{ borderColor: '#424754', scale: 1.01, y: -2 }}
                >
                  {/* Hover glow */}
                  <motion.div
                    className="absolute inset-0 rounded opacity-0"
                    whileHover={{ opacity: 1 }}
                    style={{ background: 'radial-gradient(circle at 30% 30%, rgba(173,198,255,0.04), transparent 70%)' }}
                  />
                  <div className="flex justify-between items-start mb-2 relative z-10">
                    <motion.div
                      className="w-2 h-2 rounded-full mt-0.5"
                      style={{ backgroundColor: dotColor }}
                      animate={p.rejected ? {} : { scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }}
                      transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.3 }}
                    />
                    <span className="font-mono text-[10px] text-[#8c909f]">ID: {p.id}</span>
                  </div>
                  <h4 className="font-semibold text-[13px] mb-1 relative z-10"
                    style={{ color: p.rejected ? '#8c909f' : '#e2e2e6' }}>
                    {p.displayName}
                  </h4>
                  {p.rejected ? (
                    <p className="font-mono text-[10px] text-[#8c909f] uppercase tracking-[0.06em] relative z-10">
                      REJECTED (p &lt; 0.01)
                    </p>
                  ) : (
                    <p className="font-mono text-[11px] text-[#8c909f] mb-2 relative z-10">
                      Confidence: <AnimatedNumber value={p.confidence} decimals={1} suffix="%" />
                    </p>
                  )}
                  {!p.rejected && (
                    <BeliefBar value={p.confidence} color={p.confidence > 10 ? '#ffb95f' : '#464950'} delay={i * 0.1} />
                  )}
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
