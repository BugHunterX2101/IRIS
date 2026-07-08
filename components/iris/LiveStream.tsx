'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useIRIS } from '@/lib/iris-context'
import { AnomalyType, TranscriptEntry } from '@/lib/iris-simulation'
import { cn } from '@/lib/utils'
import { NeuralGlobe } from './NeuralGlobe'
import { AnimatedNumber } from './AnimatedNumber'

// ── Client-only timestamp wrapper (fixes SSR ↔ client hydration mismatch) ────
function ClientTimestamp({ value }: { value: string }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return <span className="font-mono text-[10px] text-[#8c909f]">{value}</span>
}

// ── Anomaly badge ─────────────────────────────────────────────────────────────
function AnomalyBadge({ type }: { type: AnomalyType }) {
  const variants = {
    CONTRADICTION:     { bg: 'bg-[#ffb4ab]/10', border: 'border-[#ffb4ab]/40', text: 'text-[#ffb4ab]', label: 'CONTRADICTION DETECTED' },
    EVASION:           { bg: 'bg-[#ffb95f]/10', border: 'border-[#ffb95f]/40', text: 'text-[#ffb95f]', label: 'EVASION DETECTED' },
    TECHNICAL_CROSS_REF: { bg: 'bg-[#adc6ff]/10', border: 'border-[#adc6ff]/40', text: 'text-[#adc6ff]', label: 'TECHNICAL CROSS-REF' },
    NONE: null,
  }
  const v = variants[type]
  if (!v) return null
  return (
    <motion.span
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        'inline-block font-mono text-[10px] tracking-[0.1em] uppercase px-2 py-0.5 rounded border',
        v.bg, v.border, v.text
      )}
    >
      {v.label}
    </motion.span>
  )
}

// ── Transcript card ────────────────────────────────────────────────────────────
function TranscriptCard({ entry, isNew }: { entry: TranscriptEntry; isNew: boolean }) {
  const hasAnomaly = entry.anomaly !== 'NONE'
  const borderColor =
    entry.anomaly === 'CONTRADICTION' ? 'border-l-[#ffb4ab]' :
    entry.anomaly === 'EVASION'       ? 'border-l-[#ffb95f]' :
    entry.anomaly === 'TECHNICAL_CROSS_REF' ? 'border-l-[#adc6ff]' :
    'border-l-transparent'

  return (
    <motion.div
      layout
      initial={isNew ? { opacity: 0, y: -16, scale: 0.97 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
      className={cn(
        'bg-[#1a1c1f] border border-[#424754] rounded p-3 relative border-l-2 holo',
        hasAnomaly ? borderColor : 'border-l-transparent'
      )}
      style={hasAnomaly ? {
        boxShadow: entry.anomaly === 'CONTRADICTION' ? '0 0 8px rgba(255,180,171,0.12)' :
                   entry.anomaly === 'EVASION'       ? '0 0 8px rgba(255,185,95,0.12)' :
                   '0 0 8px rgba(173,198,255,0.12)',
      } : undefined}
    >
      {hasAnomaly && (
        <div className="flex items-center justify-between mb-2">
          <AnomalyBadge type={entry.anomaly} />
          <ClientTimestamp value={entry.timestamp} />
        </div>
      )}
      {!hasAnomaly && (
        <div className="flex items-center justify-between mb-1">
          <span className="font-mono text-[11px] text-[#c2c6d6]">{entry.speaker}</span>
          <ClientTimestamp value={entry.timestamp} />
        </div>
      )}
      <p className="text-[13px] text-[#e2e2e6] leading-relaxed">
        {hasAnomaly && <span className="font-semibold text-[#c2c6d6]">{entry.speaker}: </span>}
        {entry.text}
      </p>
      {entry.anomalyNote && (
        <p className="mt-2 font-mono text-[11px] text-[#ffb4ab] flex items-center gap-1">
          <span>⚠</span><span>{entry.anomalyNote}</span>
        </p>
      )}
      {entry.crossRef && (
        <p className="mt-2 font-mono text-[11px] text-[#adc6ff] flex items-center gap-1">
          <span className="material-symbols-outlined text-[12px]">verified</span>
          <span>{entry.crossRef}</span>
        </p>
      )}
      {(entry.microExpression || entry.vocalTension) && (
        <div className="mt-2 flex gap-2 flex-wrap">
          {entry.microExpression && (
            <motion.span
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="font-mono text-[10px] tracking-[0.08em] px-2 py-0.5 border border-[#424754] rounded text-[#c2c6d6] bg-[#282a2d]"
            >
              MICRO-EXPRESSION: {entry.microExpression}
            </motion.span>
          )}
          {entry.vocalTension && (
            <motion.span
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.07 }}
              className="font-mono text-[10px] tracking-[0.08em] px-2 py-0.5 border border-[#424754] rounded text-[#c2c6d6] bg-[#282a2d]"
            >
              VOCAL TENSION: {entry.vocalTension}
            </motion.span>
          )}
        </div>
      )}
    </motion.div>
  )
}

// ── BPM Waveform bars ──────────────────────────────────────────────────────────
function BpmWave() {
  return (
    <div className="flex items-end gap-[2px] h-5">
      {[1,2,3,4,5,6,7].map((i) => (
        <div
          key={i}
          className={cn('w-[3px] rounded-full bg-[#adc6ff]', `wave-bar-${((i - 1) % 5) + 1}`)}
          style={{ minHeight: 3 }}
        />
      ))}
    </div>
  )
}

// ── Radar overlay ─────────────────────────────────────────────────────────────
function RadarPing({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <motion.div
        className="w-16 h-16 rounded-full border border-[#adc6ff]/60"
        initial={{ scale: 0.3, opacity: 0.8 }}
        animate={{ scale: 2.5, opacity: 0 }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', repeatDelay: 0.4 }}
      />
    </div>
  )
}

// ── Camera feed card ──────────────────────────────────────────────────────────
function CameraFeed({
  src, label, dot, showBpmOverlay, bpm, bodyTemp, showAudioBars, isMain
}: {
  src: string
  label: string
  dot: string
  showBpmOverlay?: boolean
  bpm?: number
  bodyTemp?: number
  showAudioBars?: boolean
  isMain?: boolean
}) {
  const [hovered, setHovered] = useState(false)
  const [ping, setPing] = useState(false)

  useEffect(() => {
    if (!isMain) return
    const t = setInterval(() => setPing((p) => !p), 3000)
    return () => clearInterval(t)
  }, [isMain])

  return (
    <motion.div
      className={cn(
        'relative bg-[#111316] border border-[#424754] rounded overflow-hidden aspect-video cursor-pointer',
        isMain && 'glow-blue'
      )}
      style={isMain && hovered ? { boxShadow: '0 0 24px rgba(173,198,255,0.35), 0 0 48px rgba(173,198,255,0.1)' } : undefined}
      whileHover={{ scale: 1.015 }}
      transition={{ duration: 0.2 }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
    >
      {/* Feed image */}
      <img
        src={src}
        alt={label}
        className={cn(
          'w-full h-full object-cover crt-flicker',
          !isMain && 'grayscale opacity-60'
        )}
        style={isMain ? { filter: 'brightness(0.88) contrast(1.05)' } : undefined}
      />

      {/* Scanline sweep */}
      <div className="scanline" style={{ animationDuration: isMain ? '2.8s' : '4s', animationDelay: isMain ? '0s' : '1.4s' }} />

      {/* CRT vignette overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)',
        }}
      />

      {/* Neon border on hover */}
      <motion.div
        className="absolute inset-0 pointer-events-none rounded border-2"
        animate={{ borderColor: hovered ? 'rgba(173,198,255,0.5)' : 'rgba(173,198,255,0.12)' }}
        transition={{ duration: 0.3 }}
      />

      {/* Radar ping for main cam */}
      <RadarPing active={ping} />

      {/* Label chip */}
      <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-[#111316]/80 backdrop-blur-sm px-2 py-1 border border-[#424754] rounded">
        <span className="w-1.5 h-1.5 rounded-full iris-pulse" style={{ backgroundColor: dot }} />
        <span className="font-mono text-[10px] tracking-[0.1em] uppercase">{label}</span>
      </div>

      {/* BPM / Temp overlay */}
      {showBpmOverlay && bpm !== undefined && bodyTemp !== undefined && (
        <motion.div
          className="absolute bottom-2 left-2 font-mono text-[11px] text-[#adc6ff] bg-[#111316]/80 px-2 py-1 rounded border border-[#adc6ff]/20 flex items-center gap-2"
          animate={{ opacity: [1, 0.7, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <BpmWave />
          <span>BPM: {bpm} | TEMP: {bodyTemp.toFixed(1)}°C</span>
        </motion.div>
      )}

      {/* Audio waveform for INTV */}
      {showAudioBars && (
        <div className="absolute bottom-2 right-2 flex gap-0.5 items-end">
          {[1,2,3,4,5].map((i) => (
            <div
              key={i}
              className={cn('w-1 rounded-t-sm bg-[#c4c6ce]', `wave-bar-${i}`)}
              style={{ minHeight: 3 }}
            />
          ))}
        </div>
      )}

      {/* REC badge for main */}
      {isMain && (
        <div className="absolute top-2 right-2 flex items-center gap-1 bg-[#ffb4ab]/15 border border-[#ffb4ab]/30 rounded px-1.5 py-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab] iris-pulse" />
          <span className="font-mono text-[9px] text-[#ffb4ab] tracking-wider">REC</span>
        </div>
      )}
    </motion.div>
  )
}

// ── Candidate state banner ───────────────────────────────────────────────────
function CandidateStateBanner() {
  const { state } = useIRIS()
  const { candidateState, nameMismatchWarning, missingInfoWarnings, ambiguityReport } = state

  const banners: { condition: boolean; color: string; icon: string; text: string }[] = [
    {
      condition: candidateState === 'BOOTSTRAPPING',
      color: '#8c909f', icon: 'hourglass_top',
      text: 'BOOTSTRAPPING — collecting initial participant signals...',
    },
    {
      condition: candidateState === 'AMBIGUOUS' || ambiguityReport.active,
      color: '#ffb95f', icon: 'help',
      text: `AMBIGUOUS — participants ${ambiguityReport.participant1Id} and ${ambiguityReport.participant2Id} within ${ambiguityReport.delta.toFixed(1)}% confidence. ${ambiguityReport.resolutionStrategy}`,
    },
    {
      condition: !!nameMismatchWarning,
      color: '#ffb4ab', icon: 'person_alert',
      text: `NAME MISMATCH — ${nameMismatchWarning}`,
    },
    {
      condition: missingInfoWarnings.length > 0 && candidateState === 'MISSING_INFO',
      color: '#ffb95f', icon: 'info',
      text: `MISSING INFORMATION — ${missingInfoWarnings[0]}`,
    },
  ]

  const active = banners.find((b) => b.condition)
  if (!active) return null

  return (
    <motion.div
      key={active.text.slice(0, 30)}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="mx-4 mt-3 flex items-start gap-2 px-3 py-2 rounded border text-[12px] font-mono shrink-0"
      style={{
        borderColor: `${active.color}40`,
        backgroundColor: `${active.color}0d`,
        color: active.color,
      }}
    >
      <span className="material-symbols-outlined text-[16px] mt-0.5 shrink-0">{active.icon}</span>
      <span className="leading-snug">{active.text}</span>
    </motion.div>
  )
}

// ── Main export ───────────────────────────────────────────────────────────────
export function LiveStream() {
  const { state } = useIRIS()
  const newestId = state.transcript[0]?.id
  const topCandidate = state.participants.find((p) => p.isCandidate)
  const [markerText, setMarkerText] = useState('')
  const [markers, setMarkers] = useState<string[]>([])

  function submitMarker() {
    if (!markerText.trim()) return
    setMarkers((prev) => [markerText.trim(), ...prev].slice(0, 5))
    setMarkerText('')
  }

  return (
    <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
      {/* ── Left: video feeds ─────────────────────────────── */}
      <section className="flex-1 flex flex-col border-r border-[#424754] bg-[#0c0e11] min-w-0">
        {/* Feed header */}
        <motion.div
          className="px-5 py-3 border-b border-[#424754] flex items-center justify-between bg-[#1e2023]/50"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-2">
            <motion.span
              className="material-symbols-outlined text-[#ffb95f] text-[20px]"
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              videocam
            </motion.span>
            <h2 className="font-semibold text-[14px] text-[#e2e2e6] tracking-wide glitch">
              ACTIVE FEED // ROOM 4B
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] tracking-[0.08em] text-[#8c909f]">
              REC: {state.recordingTime}
            </span>
            <span className="w-2 h-2 rounded-full bg-[#ffb4ab] iris-pulse" />
          </div>
        </motion.div>

        {/* State banner */}
        <AnimatePresence>
          <CandidateStateBanner />
        </AnimatePresence>

        {/* Video grid */}
        <div className="flex-1 p-4 grid grid-cols-2 gap-4 overflow-y-auto">
          <CameraFeed
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuB7PGgcy-3uY8QRRSAfgH7hDwyo6nh7idwQCmR6KKpyWjlowXWKlhG0Ww34B5k2i3EIplxjd-Go-S5XXIN9TipBZW25vlJ9CzsS8zPoy9Ltjf9H4U6qsaLSaTD8CTKBd4O07JOn7-FGVcwhXon8nsvDtpWd0Cxx3ZkJj-tkS5_6GauxwPCt9jmexYvc5L3pPhUeXed4c3AZoCvUhwASBfLhs3PNLmUQprpkhIe3FaV89QBb-LKADRDz"
            label="SUBJ-01: HOLDEN"
            dot="#adc6ff"
            showBpmOverlay
            bpm={state.bpm}
            bodyTemp={state.bodyTemp}
            isMain
          />
          <CameraFeed
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAUu0WYFlnzhz9Jo9en5B5FPsAjyoqiFRMC_J7Pdw0NpodCAW5bB6u1Ko7KMhG_f6QFPZREGi2NryeP8pR5GiFUhCt3th7bvLgzxA_aYG3Id8h6Z13ZGNju8EMAeiCs2KYN6LHjj2L3Gj_7z1qJJqN1AKRcdLZMpbv-1iCofMDSDzDBrTtegF056FYdBb1XU6YAz7BsGstyC7LsK1yIbUUIjijFsUkkIY4fz6mYPMqNYIEVNDBBlUm1"
            label="INTV-01: CHEN"
            dot="#c4c6ce"
            showAudioBars
          />
          <CameraFeed
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAMvVTXdFOP_wfw4EIgeRNOO7tPRHFkwK42bqYceny-1OwNY1wG4c9r--hwBGKIYD3_1eKwgUvCSVnqCU7Gl3ThzxhzmsbCbVkGKEqLGECbSIIAj9apETCcoxtPst6hgJjalRZszu1AXSyTK5Vj1Ij5tPdXkdpfXG0AydEBG7EtuNKN27-4ZfGQqGx622JUqn-7xCPC1YOAfaXWCKP8pLZN9-9WDnumutuS3Egp_RanwZSz4ehU2Dzy"
            label="CAM-OVERVIEW"
            dot="#8c909f"
          />

          {/* 4th slot: live hex grid + metrics */}
          <motion.div
            className="relative bg-[#0c0e11] border border-[#424754] rounded overflow-hidden aspect-video flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {/* Animated grid overlay */}
            <div className="absolute inset-0 grid-bg opacity-60" />
            {/* Rotating concentric rings */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {[40, 60, 80].map((r, i) => (
                <motion.div
                  key={r}
                  className="absolute rounded-full border border-[#adc6ff]/10"
                  style={{ width: r * 2, height: r * 2 }}
                  animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
                  transition={{ duration: 8 + i * 4, repeat: Infinity, ease: 'linear' }}
                />
              ))}
              <motion.div
                className="w-4 h-4 rounded-full border-2 border-[#adc6ff]/60"
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={{ boxShadow: '0 0 12px rgba(173,198,255,0.4)' }}
              />
            </div>
            <div className="relative z-10 text-center space-y-1 px-3">
              <div className="font-mono text-[9px] tracking-[0.15em] uppercase text-[#8c909f]">SIGNAL ANALYSIS</div>
              <div className="font-mono text-[20px] font-bold text-[#adc6ff] lr-pulse">
                <AnimatedNumber value={state.globalConfidence} decimals={0} suffix="%" />
              </div>
              <div className="font-mono text-[9px] text-[#8c909f]">CONFIDENCE</div>
            </div>
            <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-[#111316]/80 backdrop-blur-sm px-2 py-1 border border-[#424754] rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ffb95f] iris-pulse" />
              <span className="font-mono text-[10px] tracking-[0.1em] uppercase">ANALYTICS</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Right: Behavioral Inference ───────────────────── */}
      <section className="w-full md:w-[400px] lg:w-[460px] flex flex-col bg-[#1e2023] shrink-0 h-full overflow-hidden">
        {/* Analysis header with 3D globe */}
        <motion.div
          className="px-5 py-4 border-b border-[#424754] bg-[#282a2d]"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-semibold text-[15px] text-[#e2e2e6] tracking-wide">BEHAVIORAL INFERENCE</h2>
            {/* Req 1: show which participant is currently leading */}
            {topCandidate && (
              <span className="font-mono text-[10px] text-[#adc6ff] bg-[#adc6ff]/10 px-2 py-0.5 rounded border border-[#adc6ff]/20">
                {topCandidate.id}: {topCandidate.displayName}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-3">
            <div>
              <div className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] mb-1">
                GLOBAL CONFIDENCE
              </div>
              <div className="font-bold text-[36px] leading-none text-[#ffb95f] lr-pulse tabular-nums">
                <AnimatedNumber value={state.globalConfidence} decimals={0} suffix="%" />
              </div>
              <div className="font-mono text-[9px] text-[#8c909f] mt-1 uppercase tracking-wider">
                {state.candidateState.replace('_', ' ')}
              </div>
            </div>
            {/* 3D Neural Globe replacing flat SVG ring */}
            <NeuralGlobe confidence={state.globalConfidence} size={100} />
          </div>
        </motion.div>

        {/* Live transcript */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#424754] flex items-center justify-between bg-[#1e2023]">
            <span className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f]">
              TRANSCRIPT &amp; ANOMALIES
            </span>
            <motion.span
              className="font-mono text-[11px] text-[#adc6ff] flex items-center gap-1"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            >
              <span className="material-symbols-outlined text-[14px]">sync</span>
              LIVE
            </motion.span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            <AnimatePresence initial={false} mode="popLayout">
              {state.transcript.map((entry, i) => (
                <TranscriptCard
                  key={entry.id}
                  entry={entry}
                  isNew={i === 0 && entry.id === newestId}
                />
              ))}
            </AnimatePresence>
          </div>

          {/* Custom marker input */}
          <div className="p-3 border-t border-[#424754] flex flex-col gap-1.5">
            {markers.length > 0 && (
              <div className="flex flex-col gap-1 max-h-16 overflow-y-auto">
                {markers.map((m, i) => (
                  <div key={i} className="font-mono text-[10px] text-[#ffb95f] flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px]">bookmark</span>
                    <span className="line-clamp-1">{m}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Add custom marker or note..."
                value={markerText}
                onChange={(e) => setMarkerText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) submitMarker()
                }}
                className="flex-1 bg-[#1a1c1f] border border-[#424754] rounded px-3 py-1.5 text-[13px] font-mono text-[#e2e2e6] placeholder-[#8c909f] focus:border-[#adc6ff] focus:outline-none transition-colors"
              />
              <motion.button
                onClick={submitMarker}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-1.5 text-[#adc6ff] hover:bg-[#adc6ff]/10 rounded transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
              </motion.button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
