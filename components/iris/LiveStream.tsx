'use client'

import { useIRIS } from '@/lib/iris-context'
import { AnomalyType, TranscriptEntry } from '@/lib/iris-simulation'
import { cn } from '@/lib/utils'

function AnomalyBadge({ type }: { type: AnomalyType }) {
  if (type === 'CONTRADICTION') {
    return (
      <span className="inline-block font-mono text-[10px] tracking-[0.1em] uppercase px-2 py-0.5 rounded bg-[#ffb4ab]/10 border border-[#ffb4ab]/30 text-[#ffb4ab]">
        CONTRADICTION DETECTED
      </span>
    )
  }
  if (type === 'EVASION') {
    return (
      <span className="inline-block font-mono text-[10px] tracking-[0.1em] uppercase px-2 py-0.5 rounded bg-[#ffb95f]/10 border border-[#ffb95f]/30 text-[#ffb95f]">
        EVASION DETECTED
      </span>
    )
  }
  if (type === 'TECHNICAL_CROSS_REF') {
    return (
      <span className="inline-block font-mono text-[10px] tracking-[0.1em] uppercase px-2 py-0.5 rounded bg-[#adc6ff]/10 border border-[#adc6ff]/30 text-[#adc6ff]">
        TECHNICAL CROSS-REF
      </span>
    )
  }
  return null
}

function TranscriptCard({ entry }: { entry: TranscriptEntry }) {
  const hasAnomaly = entry.anomaly !== 'NONE'
  const borderColor =
    entry.anomaly === 'CONTRADICTION'
      ? 'border-l-[#ffb4ab]'
      : entry.anomaly === 'EVASION'
        ? 'border-l-[#ffb95f]'
        : entry.anomaly === 'TECHNICAL_CROSS_REF'
          ? 'border-l-[#adc6ff]'
          : 'border-l-transparent'

  return (
    <div
      className={cn(
        'bg-[#1a1c1f] border border-[#424754] rounded p-3 relative border-l-2',
        hasAnomaly ? borderColor : 'border-l-transparent'
      )}
    >
      {hasAnomaly && (
        <div className="flex items-center justify-between mb-2">
          <AnomalyBadge type={entry.anomaly} />
          <span className="font-mono text-[10px] text-[#8c909f]">{entry.timestamp}</span>
        </div>
      )}
      {!hasAnomaly && (
        <div className="flex items-center justify-between mb-1">
          <span className="font-mono text-[11px] text-[#c2c6d6]">{entry.speaker}</span>
          <span className="font-mono text-[10px] text-[#8c909f]">{entry.timestamp}</span>
        </div>
      )}
      <p className="text-[13px] text-[#e2e2e6] leading-relaxed">
        {hasAnomaly && <span className="font-semibold text-[#c2c6d6]">{entry.speaker}: </span>}
        {entry.text}
      </p>
      {entry.anomalyNote && (
        <p className="mt-2 font-mono text-[11px] text-[#ffb4ab] flex items-center gap-1">
          <span>⚠</span>
          <span>{entry.anomalyNote}</span>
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
            <span className="font-mono text-[10px] tracking-[0.08em] px-2 py-0.5 border border-[#424754] rounded text-[#c2c6d6]">
              MICRO-EXPRESSION: {entry.microExpression}
            </span>
          )}
          {entry.vocalTension && (
            <span className="font-mono text-[10px] tracking-[0.08em] px-2 py-0.5 border border-[#424754] rounded text-[#c2c6d6]">
              VOCAL TENSION: {entry.vocalTension}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

// Confidence ring SVG
function ConfidenceRing({ value }: { value: number }) {
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const filled = (value / 100) * circumference
  const offset = circumference - filled

  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#2d333d" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#adc6ff"
          strokeWidth="8"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000"
        />
      </svg>
      <span
        className="material-symbols-outlined absolute text-[#adc6ff] text-[28px]"
        style={{ fontVariationSettings: "'FILL' 0" }}
      >
        psychology
      </span>
    </div>
  )
}

export function LiveStream() {
  const { state } = useIRIS()

  return (
    <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
      {/* Left pane: video feeds */}
      <section className="flex-1 flex flex-col border-r border-[#424754] bg-[#0c0e11] min-w-0">
        {/* Feed header */}
        <div className="px-5 py-3 border-b border-[#424754] flex items-center justify-between bg-[#1e2023]/50">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#ffb95f] text-[20px]">videocam</span>
            <h2 className="font-semibold text-[14px] text-[#e2e2e6] tracking-wide">ACTIVE FEED // ROOM 4B</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] tracking-[0.08em] text-[#8c909f]">
              REC: {state.recordingTime}
            </span>
            <span className="w-2 h-2 rounded-full bg-[#ffb4ab] iris-pulse" />
          </div>
        </div>

        {/* Video grid */}
        <div className="flex-1 p-4 grid grid-cols-2 gap-4 overflow-y-auto">
          {/* SUBJ-01 feed */}
          <div className="relative bg-[#111316] border border-[#424754] rounded overflow-hidden aspect-video glow-blue">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuB7PGgcy-3uY8QRRSAfgH7hDwyo6nh7idwQCmR6KKpyWjlowXWKlhG0Ww34B5k2i3EIplxjd-Go-S5XXIN9TipBZW25vlJ9CzsS8zPoy9Ltjf9H4U6qsaLSaTD8CTKBd4O07JOn7-FGVcwhXon8nsvDtpWd0Cxx3ZkJj-tkS5_6GauxwPCt9jmexYvc5L3pPhUeXed4c3AZoCvUhwASBfLhs3PNLmUQprpkhIe3FaV89QBb-LKADRDz"
              alt="Subject SUBJ-01 Holden — interrogation feed"
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 border border-[#adc6ff]/30 pointer-events-none" />
            <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-[#111316]/80 backdrop-blur-sm px-2 py-1 border border-[#424754] rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-[#adc6ff]" />
              <span className="font-mono text-[10px] tracking-[0.1em] uppercase">SUBJ-01: HOLDEN</span>
            </div>
            <div className="absolute bottom-2 left-2 font-mono text-[11px] text-[#adc6ff] bg-[#111316]/80 px-2 py-1 rounded border border-[#adc6ff]/20">
              BPM: {state.bpm} | TEMP: {state.bodyTemp.toFixed(1)}°C
            </div>
          </div>

          {/* INTV-01 feed */}
          <div className="relative bg-[#111316] border border-[#424754] rounded overflow-hidden aspect-video">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAUu0WYFlnzhz9Jo9en5B5FPsAjyoqiFRMC_J7Pdw0NpodCAW5bB6u1Ko7KMhG_f6QFPZREGi2NryeP8pR5GiFUhCt3th7bvLgzxA_aYG3Id8h6Z13ZGNju8EMAeiCs2KYN6LHjj2L3Gj_7z1qJJqN1AKRcdLZMpbv-1iCofMDSDzDBrTtegF056FYdBb1XU6YAz7BsGstyC7LsK1yIbUUIjijFsUkkIY4fz6mYPMqNYIEVNDBBlUm1"
              alt="Interviewer INTV-01 Chen"
              className="w-full h-full object-cover opacity-60 grayscale"
            />
            <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-[#111316]/80 backdrop-blur-sm px-2 py-1 border border-[#424754] rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-[#c4c6ce]" />
              <span className="font-mono text-[10px] tracking-[0.1em] uppercase">INTV-01: CHEN</span>
            </div>
            <div className="absolute bottom-2 right-2 flex gap-0.5 items-end">
              {[3, 5, 4, 6, 3].map((h, i) => (
                <div
                  key={i}
                  className="w-1 bg-[#c4c6ce] rounded-t-sm transition-all duration-300"
                  style={{ height: `${h * 4}px`, opacity: 0.4 + i * 0.1 }}
                />
              ))}
            </div>
          </div>

          {/* CAM-OVERVIEW */}
          <div className="relative bg-[#111316] border border-[#424754] rounded overflow-hidden aspect-video">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAMvVTXdFOP_wfw4EIgeRNOO7tPRHFkwK42bqYceny-1OwNY1wG4c9r--hwBGKIYD3_1eKwgUvCSVnqCU7Gl3ThzxhzmsbCbVkGKEqLGECbSIIAj9apETCcoxtPst6hgJjalRZszu1AXSyTK5Vj1Ij5tPdXkdpfXG0AydEBG7EtuNKN27-4ZfGQqGx622JUqn-7xCPC1YOAfaXWCKP8pLZN9-9WDnumutuS3Egp_RanwZSz4ehU2Dzy"
              alt="CAM-OVERVIEW — wide angle room surveillance"
              className="w-full h-full object-cover opacity-60 grayscale"
            />
            <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-[#111316]/80 backdrop-blur-sm px-2 py-1 border border-[#424754] rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8c909f]" />
              <span className="font-mono text-[10px] tracking-[0.1em] uppercase">CAM-OVERVIEW</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right pane: behavioral inference */}
      <section className="w-full md:w-[400px] lg:w-[460px] flex flex-col bg-[#1e2023] shrink-0 h-full overflow-hidden">
        {/* Analysis header */}
        <div className="px-5 py-4 border-b border-[#424754] bg-[#282a2d]">
          <h2 className="font-semibold text-[15px] text-[#e2e2e6] mb-4 tracking-wide">BEHAVIORAL INFERENCE</h2>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] mb-1">
                GLOBAL CONFIDENCE
              </div>
              <div className="font-bold text-[36px] leading-none text-[#ffb95f]">
                {Math.round(state.globalConfidence)}
                <span className="text-[20px]">%</span>
              </div>
            </div>
            <ConfidenceRing value={state.globalConfidence} />
          </div>
        </div>

        {/* Live transcript */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#424754] flex items-center justify-between bg-[#1e2023]">
            <span className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f]">
              TRANSCRIPT &amp; ANOMALIES
            </span>
            <span className="font-mono text-[11px] text-[#adc6ff] flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">sync</span>
              LIVE
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {state.transcript.map((entry) => (
              <TranscriptCard key={entry.id} entry={entry} />
            ))}
          </div>

          {/* Custom marker input */}
          <div className="p-3 border-t border-[#424754] flex items-center gap-2">
            <input
              type="text"
              placeholder="Add custom marker or note..."
              className="flex-1 bg-[#1a1c1f] border border-[#424754] rounded px-3 py-1.5 text-[13px] font-mono text-[#e2e2e6] placeholder-[#8c909f] focus:border-[#adc6ff] focus:outline-none transition-colors"
            />
            <button className="p-1.5 text-[#adc6ff] hover:bg-[#adc6ff]/10 rounded transition-colors">
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
