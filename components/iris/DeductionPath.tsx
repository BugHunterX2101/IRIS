'use client'

import { useIRIS } from '@/lib/iris-context'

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
}

function TierNode({ tier, title, timeSuffix, signal, lr, lrColor, progress, barColor, note, isActive }: TierNodeProps) {
  const dotBorderColor = lrColor
  const isT3 = tier === 3

  return (
    <div className="relative group">
      {/* Timeline dot */}
      <div
        className="absolute -left-[29px] top-1 w-3 h-3 rounded-full bg-[#111316] border-2 z-10 transition-shadow duration-300"
        style={{
          borderColor: dotBorderColor,
          boxShadow: isActive ? `0 0 8px ${dotBorderColor}80` : undefined,
        }}
      />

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
          <span className="font-mono text-[12px] font-bold" style={{ color: lrColor }}>
            +LR {lr.toFixed(1)}
          </span>
        </div>
        <div className="w-full h-2 bg-[#111316] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${Math.min(100, progress)}%`,
              backgroundColor: barColor,
            }}
          />
        </div>
        <p className="font-body text-[12px] text-[#8c909f] mt-3 leading-relaxed">{note}</p>
      </div>
    </div>
  )
}

export function DeductionPath() {
  const { state } = useIRIS()

  const t1Progress = (state.tier1LR / 8) * 100
  const t2Progress = (state.tier2LR / 8) * 60
  const t3Progress = (state.tier3LR / 20) * 100

  return (
    <div className="flex-1 overflow-y-auto p-6">
      {/* Context header */}
      <div className="mb-7 border-l-2 border-[#adc6ff] pl-4">
        <div className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#adc6ff] mb-2">
          EXPLAINABILITY REPORT
        </div>
        <h1 className="text-[28px] font-bold text-[#e2e2e6] leading-tight mb-2">Deduction Path Analysis</h1>
        <p className="text-[13px] text-[#8c909f] max-w-3xl leading-relaxed">
          Auditable timeline of signal convergence for the current candidate. Displays Likelihood Ratio (LR)
          contributions across Tier 1, 2, and 3 vectors leading to high-confidence identity resolution.
        </p>
        <div className="flex items-center gap-3 mt-4">
          <div className="flex items-center gap-2 px-2 py-1 bg-[#adc6ff]/10 border border-[#adc6ff]/30 rounded">
            <div
              className="w-2 h-2 rounded-full bg-[#adc6ff]"
              style={{ boxShadow: '0 0 8px rgba(173,198,255,0.4)' }}
            />
            <span className="font-mono text-[11px] text-[#adc6ff]">
              CONFIDENCE: {state.resolutionConfidence.toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center px-2 py-1 bg-[#282a2d] border border-[#424754] rounded">
            <span className="font-mono text-[11px] text-[#8c909f]">STATUS: RESOLVED</span>
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Signal convergence timeline — 8 cols */}
        <div className="xl:col-span-8 bg-[#1e2023] border border-[#424754] rounded-lg p-6">
          <h4 className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754] pb-3 mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px]">account_tree</span>
            SIGNAL CONVERGENCE TIMELINE
          </h4>

          {/* Timeline container */}
          <div className="relative pl-8">
            {/* Vertical track */}
            <div className="absolute left-[15px] top-4 bottom-4 w-px bg-[#424754]" />

            <div className="space-y-10">
              <TierNode
                tier={1}
                title="Tier 1: Behavioral Baseline"
                timeSuffix="T-MINUS 12H"
                signal={state.tier1Signal}
                lr={state.tier1LR}
                lrColor="#adc6ff"
                progress={t1Progress}
                barColor="#adc6ff"
                note={state.tier1Note}
                isActive={false}
              />
              <TierNode
                tier={2}
                title="Tier 2: Temporal Anomaly"
                timeSuffix="T-MINUS 2H"
                signal={state.tier2Signal}
                lr={state.tier2LR}
                lrColor="#ffb95f"
                progress={t2Progress}
                barColor="#ffb95f"
                note={state.tier2Note}
                isActive={false}
              />
              <TierNode
                tier={3}
                title="Tier 3: Identity Verification"
                timeSuffix="T-MINUS 0M"
                signal={state.tier3Signal}
                lr={state.tier3LR}
                lrColor="#adc6ff"
                progress={t3Progress}
                barColor="#adc6ff"
                note={state.tier3Note}
                isActive={true}
              />
            </div>
          </div>
        </div>

        {/* Right panel — 4 cols */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* LR Summary */}
          <div className="bg-[#1e2023] border border-[#424754] rounded-lg p-5">
            <h4 className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754] pb-3 mb-4">
              LR SUMMARY
            </h4>
            <div className="flex flex-col items-center justify-center py-5">
              <span
                className="text-[40px] font-bold text-[#e2e2e6] leading-none mb-1 tabular-nums"
              >
                +{state.cumulativeLR.toFixed(1)}
              </span>
              <span className="font-mono text-[11px] text-[#8c909f]">Cumulative LR</span>
            </div>
            <div className="space-y-2 border-t border-[#424754] pt-4">
              <div className="flex justify-between items-center hover:bg-white/5 p-1.5 rounded transition-colors">
                <span className="text-[13px] text-[#8c909f]">Behavioral (T1)</span>
                <span className="font-mono text-[13px] text-[#e2e2e6]">{state.tier1LR.toFixed(1)}</span>
              </div>
              <div className="flex justify-between items-center hover:bg-white/5 p-1.5 rounded transition-colors">
                <span className="text-[13px] text-[#8c909f]">Temporal (T2)</span>
                <span className="font-mono text-[13px] text-[#e2e2e6]">{state.tier2LR.toFixed(1)}</span>
              </div>
              <div className="flex justify-between items-center hover:bg-white/5 p-1.5 rounded transition-colors">
                <span className="text-[13px] text-[#8c909f]">Identity (T3)</span>
                <span className="font-mono text-[13px] text-[#adc6ff] font-bold">{state.tier3LR.toFixed(1)}</span>
              </div>
            </div>
          </div>

          {/* Investigator actions */}
          <div className="bg-[#1e2023] border border-[#424754] rounded-lg p-5 flex-1">
            <h4 className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#8c909f] border-b border-[#424754] pb-3 mb-4">
              INVESTIGATOR ACTIONS
            </h4>
            <div className="space-y-2">
              <button className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-transparent border border-[#424754] rounded text-[#e2e2e6] text-[13px] font-semibold hover:bg-white/5 hover:border-[#adc6ff]/50 transition-colors">
                <span className="material-symbols-outlined text-[18px]">fact_check</span>
                Verify Manually
              </button>
              <button className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-transparent border border-[#424754] rounded text-[#e2e2e6] text-[13px] font-semibold hover:bg-white/5 hover:border-[#ffb95f]/50 transition-colors">
                <span className="material-symbols-outlined text-[18px]">flag</span>
                Escalate Alert
              </button>
            </div>

            {/* Resolution note */}
            <div className="mt-5 pt-4 border-t border-[#424754]">
              <div className="flex items-start gap-3 bg-[#282a2d] p-3 rounded border border-[#424754]">
                <span className="material-symbols-outlined text-[#ffb95f] text-[20px] mt-0.5 shrink-0">info</span>
                <div>
                  <span className="font-semibold text-[12px] text-[#e2e2e6] block mb-1">Resolution Note</span>
                  <span className="text-[12px] text-[#8c909f] leading-relaxed">{state.resolutionNote}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
