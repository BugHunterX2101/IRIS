'use client'

import { useIRIS } from '@/lib/iris-context'
import { IngestionLog, LogLevel } from '@/lib/iris-simulation'
import { cn } from '@/lib/utils'

function LogLevelBadge({ level }: { level: LogLevel }) {
  const colors: Record<LogLevel, string> = {
    INFO: 'text-[#adc6ff]',
    WARN: 'text-[#ffb95f]',
    TRACE: 'text-[#8c909f]',
    ERROR: 'text-[#ffb4ab]',
  }
  return <span className={cn('font-mono text-[10px] tracking-[0.05em] shrink-0', colors[level])}>{level}</span>
}

function BeliefBar({ value, color = '#adc6ff' }: { value: number; color?: string }) {
  return (
    <div className="w-full h-1.5 bg-[#282a2d] rounded-full overflow-hidden mt-2">
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.min(100, value)}%`, backgroundColor: color }}
      />
    </div>
  )
}

export function EvidenceBoard() {
  const { state } = useIRIS()
  const candidate = state.participants.find((p) => p.isCandidate)!
  const alternatives = state.participants.filter((p) => !p.isCandidate)

  // Bar chart data for belief distribution (simulated prior→posterior)
  const barData = [0.04, 0.08, 0.14, candidate.confidence / 100, 0.07, 0.03]

  return (
    <div className="flex-1 overflow-y-auto p-6 grid-bg">
      {/* Page header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] font-bold text-[#e2e2e6] tracking-tight leading-none mb-1">
            Evidence Board Matrix
          </h1>
          <p className="text-[13px] text-[#8c909f]">Real-time Bayesian inference and entity resolution cluster.</p>
        </div>
        <div className="flex gap-3">
          <div className="bg-[#1e2023]/80 backdrop-blur-sm border border-[#424754] px-3 py-2 rounded flex flex-col items-end">
            <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] mb-0.5">
              GLOBAL ENTROPY
            </span>
            <span className="font-mono text-[13px] text-[#ffb95f]">{state.globalEntropy.toFixed(3)} nats ▼</span>
          </div>
          <div className="bg-[#1e2023]/80 backdrop-blur-sm border border-[#424754] px-3 py-2 rounded flex flex-col items-end">
            <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] mb-0.5">
              RESOLUTION CONFIDENCE
            </span>
            <span className="font-mono text-[13px] text-[#adc6ff]" style={{ textShadow: '0 0 8px rgba(173,198,255,0.4)' }}>
              {state.resolutionConfidence.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Bento grid */}
      <div className="grid grid-cols-12 gap-4">
        {/* Confirmed candidate — 8 cols */}
        <div className="col-span-12 lg:col-span-8 bg-[#282a2d] border border-[#adc6ff] rounded-lg overflow-hidden glow-blue-strong">
          <div className="px-4 py-3 border-b border-[#adc6ff]/30 bg-[#adc6ff]/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[#adc6ff] text-[22px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                verified_user
              </span>
              <span
                className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#adc6ff]"
                style={{ textShadow: '0 0 8px rgba(173,198,255,0.4)' }}
              >
                CONFIRMED CANDIDATE
              </span>
            </div>
            <span className="font-mono text-[12px] text-[#adc6ff] bg-[#adc6ff]/10 px-2 py-0.5 rounded border border-[#adc6ff]/20">
              ID: {candidate.id}
            </span>
          </div>

          <div className="p-5 flex flex-col sm:flex-row gap-5">
            {/* Image */}
            <div className="w-44 h-44 shrink-0 relative rounded border border-[#424754] overflow-hidden">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAmV4ZhR93TkHeB53N_xHfd8r2dEfWs0WJ-AdMjaIfIr2lU-upjVL8t5MHeQvm_CQz2irOo9BpAIjHtFIk-BmuNIrwi6mLDFCDxrRm9rQ83reO8r1GagZaGcJqP2JnvYqeixkbCDb0pxGBoJKyUpo0SKdy-Myi6kag9XnpOb2BIXz0h_BBgqvfxJga0zW2LFbytynOzS-N6spWbfW8LMFwqYVwnHDvSWoje97NJLevlsLTx0X7p-HN4"
                alt="MacBook Pro candidate device"
                className="w-full h-full object-cover grayscale opacity-80 mix-blend-luminosity"
              />
              <div className="absolute inset-0 border-4 border-[#adc6ff]/15 pointer-events-none" />
              <div className="absolute top-2 right-2 w-2.5 h-2.5 bg-[#adc6ff] rounded-full iris-pulse shadow-[0_0_8px_rgba(173,198,255,0.8)]" />
            </div>

            {/* Info */}
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <h2 className="text-[22px] font-bold text-[#e2e2e6] leading-tight mb-1 truncate">
                  {candidate.label}
                </h2>
                <p className="font-mono text-[11px] text-[#8c909f] mb-4">
                  MAC: 00:1A:2B:3C:4D:5E | IP: 192.168.1.104
                </p>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="border-l-2 border-[#adc6ff]/50 pl-3">
                    <div className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">BELIEF SCORE</div>
                    <div className="font-mono text-[20px] text-[#adc6ff] font-bold">{candidate.confidence.toFixed(1)}%</div>
                  </div>
                  <div className="border-l-2 border-[#424754] pl-3">
                    <div className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">LAST SEEN</div>
                    <div className="font-mono text-[15px] text-[#e2e2e6]">{candidate.lastSeen}</div>
                  </div>
                </div>
              </div>

              {/* Bayesian alignment bar */}
              <div className="border border-[#424754] rounded p-3 bg-[#1e2023]">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">
                    BAYESIAN INFERENCE ALIGNMENT
                  </span>
                  <span className="font-mono text-[11px] text-[#adc6ff] iris-pulse">CALCULATING...</span>
                </div>
                <div className="w-full h-2 bg-[#333538] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${state.bayesianProgress}%`,
                      backgroundColor: '#adc6ff',
                      boxShadow: '0 0 10px #adc6ff',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column — 4 cols */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          {/* Belief distribution chart */}
          <div className="bg-[#1e2023] border border-[#424754] rounded-lg p-4 flex flex-col">
            <h4 className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754]/50 pb-2 mb-3">
              BELIEF DISTRIBUTION
            </h4>
            <div className="relative border-b border-l border-[#424754] flex items-end p-2 gap-1 h-28">
              {barData.map((v, i) => {
                const isMain = i === 3
                return (
                  <div key={i} className="flex-1 relative flex items-end justify-center">
                    <div
                      className="w-full rounded-t-sm transition-all duration-700"
                      style={{
                        height: `${v * 100}%`,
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
          </div>

          {/* Real-time ingestion log */}
          <div className="bg-[#1e2023] border border-[#424754] rounded-lg p-4 flex-1">
            <h4 className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754]/50 pb-2 mb-2">
              REAL-TIME INGESTION
            </h4>
            <div className="space-y-1.5 overflow-hidden max-h-36">
              {state.ingestionLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <LogLevelBadge level={log.level} />
                  <span className="font-mono text-[10px] text-[#8c909f] leading-tight line-clamp-1">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Alternative hypotheses */}
        <div className="col-span-12">
          <h3 className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] mb-3">
            ALTERNATIVE HYPOTHESES
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {alternatives.map((p) => {
              const dotColor = p.rejected ? '#8c909f' : p.confidence > 10 ? '#ffb95f' : '#464950'
              return (
                <div
                  key={p.id}
                  className="bg-[#1a1c1f] border border-[#424754] rounded p-4 flex flex-col hover:bg-[#1e2023] transition-colors"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="w-2 h-2 rounded-full mt-0.5" style={{ backgroundColor: dotColor }} />
                    <span className="font-mono text-[10px] text-[#8c909f]">ID: {p.id}</span>
                  </div>
                  <h4 className="font-semibold text-[13px] text-[p.rejected ? '#8c909f' : '#e2e2e6'] mb-1"
                    style={{ color: p.rejected ? '#8c909f' : '#e2e2e6' }}>
                    {p.label}
                  </h4>
                  {p.rejected ? (
                    <p className="font-mono text-[10px] text-[#8c909f] uppercase tracking-[0.06em]">
                      REJECTED (p &lt; 0.01)
                    </p>
                  ) : (
                    <p className="font-mono text-[11px] text-[#8c909f] mb-2">
                      Confidence: {p.confidence.toFixed(1)}%
                    </p>
                  )}
                  {!p.rejected && (
                    <BeliefBar value={p.confidence} color={p.confidence > 10 ? '#ffb95f' : '#464950'} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
