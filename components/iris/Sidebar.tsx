'use client'

import { useIRIS } from '@/lib/iris-context'
import { cn } from '@/lib/utils'

const navItems = [
  { id: 'live-stream', label: 'Live Stream', icon: 'videocam' },
  { id: 'evidence-board', label: 'Evidence Board', icon: 'grid_view' },
  { id: 'deduction-path', label: 'Deduction Path', icon: 'account_tree' },
  { id: 'audit-log', label: 'Audit Log', icon: 'history' },
]

export function Sidebar() {
  const { activeScreen, setActiveScreen } = useIRIS()

  return (
    <nav
      className="hidden md:flex flex-col h-screen w-64 bg-[#1a1c1f] border-r border-[#424754] z-40 shrink-0"
      aria-label="IRIS navigation"
    >
      {/* Brand */}
      <div className="px-6 py-5 border-b border-[#424754]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-[#1e2023] flex items-center justify-center border border-[#424754]">
            <span className="material-symbols-outlined text-[#adc6ff] text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              monitor_heart
            </span>
          </div>
          <div>
            <div className="font-semibold text-[15px] text-[#e2e2e6] tracking-tight leading-none">IRIS Core</div>
            <div
              className="text-[10px] font-mono tracking-[0.1em] uppercase text-[#adc6ff] mt-1 flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#adc6ff] inline-block iris-pulse" />
              V2.4 Active
            </div>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <div className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = activeScreen === item.id
          return (
            <button
              key={item.id}
              onClick={() => setActiveScreen(item.id)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded text-left transition-all duration-150',
                active
                  ? 'text-[#adc6ff] bg-[#adc6ff]/10 border-l-2 border-[#adc6ff]'
                  : 'text-[#c2c6d6] hover:text-[#e2e2e6] hover:bg-white/5 border-l-2 border-transparent'
              )}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={active ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {item.icon}
              </span>
              <span className="text-[11px] font-mono tracking-[0.08em] uppercase font-bold">{item.label}</span>
            </button>
          )
        })}
      </div>

      {/* Export + Footer */}
      <div className="p-4 border-t border-[#424754]">
        <button className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-[#adc6ff] text-[#002e6a] font-semibold text-[13px] rounded hover:bg-[#d8e2ff] transition-colors">
          <span className="material-symbols-outlined text-[18px]">download</span>
          Export Case
        </button>
        <div className="mt-3 space-y-0.5">
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded text-[#c2c6d6] hover:text-[#e2e2e6] hover:bg-white/5 transition-colors">
            <span className="material-symbols-outlined text-[18px]">settings</span>
            <span className="text-[13px]">Settings</span>
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded text-[#c2c6d6] hover:text-[#e2e2e6] hover:bg-white/5 transition-colors">
            <span className="material-symbols-outlined text-[18px]">contact_support</span>
            <span className="text-[13px]">Support</span>
          </button>
        </div>
      </div>
    </nav>
  )
}
