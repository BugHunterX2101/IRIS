'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { AnimatedNumber } from './AnimatedNumber'

type StatusFilter = 'ALL' | 'CONFIRMED' | 'AMBIGUOUS'

interface AuditRecord {
  id: string
  interviewId: string
  timestamp: string
  candidateName: string
  candidatePhoto?: string
  status: 'RESOLVED' | 'AMBIGUOUS'
  confidence: number
}

const AUDIT_RECORDS: AuditRecord[] = [
  {
    id: 'r-1', interviewId: 'IR-992-A', timestamp: '2023-10-27 14:32Z',
    candidateName: 'Elias Vance',
    candidatePhoto: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDfUWXLjD9TK23PdycQ6m95wi5Hp98FAaE9vgoIQtBbtGYi09rhwIBFaS2XOvkglXGb9WoRtGMqsl7s6gYvRiD9zZNfy3sTsEStbqC6V8CSUGHykVN0xqE-1ck5zW0LBWVonGRmO72yM38h5yAYvKuVog-jw8MPVGcPffa6I5-mxwmrmAYYcnsTP3PiHBSlrZHEsQlxn6LJ05d8WJGcuzONn0gU72QRG1xlWslpXTEUbs-Be8F_dLqj',
    status: 'RESOLVED', confidence: 94.2,
  },
  {
    id: 'r-2', interviewId: 'IR-991-B', timestamp: '2023-10-27 11:15Z',
    candidateName: 'Unknown Subject 4', status: 'AMBIGUOUS', confidence: 42.8,
  },
  {
    id: 'r-3', interviewId: 'IR-988-X', timestamp: '2023-10-26 09:05Z',
    candidateName: 'Sarah Jenkins',
    candidatePhoto: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDfUWXLjD9TK23PdycQ6m95wi5Hp98FAaE9vgoIQtBbtGYi09rhwIBFaS2XOvkglXGb9WoRtGMqsl7s6gYvRiD9zZNfy3sTsEStbqC6V8CSUGHykVN0xqE-1ck5zW0LBWVonGRmO72yM38h5yAYvKuVog-jw8MPVGcPffa6I5-mxwmrmAYYcnsTP3PiHBSlrZHEsQlxn6LJ05d8WJGcuzONn0gU72QRG1xlWslpXTEUbs-Be8F_dLqj',
    status: 'RESOLVED', confidence: 88.5,
  },
  {
    id: 'r-4', interviewId: 'IR-987-C', timestamp: '2023-10-25 16:48Z',
    candidateName: 'Marcus Webb', status: 'RESOLVED', confidence: 96.1,
  },
  {
    id: 'r-5', interviewId: 'IR-985-D', timestamp: '2023-10-25 10:22Z',
    candidateName: 'Unknown Subject 2', status: 'AMBIGUOUS', confidence: 51.3,
  },
  {
    id: 'r-6', interviewId: 'IR-984-A', timestamp: '2023-10-24 14:00Z',
    candidateName: 'Priya Nair', status: 'RESOLVED', confidence: 91.7,
  },
]

const PAGE_SIZE = 5

// ── Status badge ───────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: 'RESOLVED' | 'AMBIGUOUS' }) {
  if (status === 'RESOLVED') {
    return (
      <motion.span
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#adc6ff]/10 border border-[#adc6ff]/20 text-[#adc6ff] font-mono text-[9px] tracking-[0.08em] uppercase glow-blue"
        whileHover={{ scale: 1.05, boxShadow: '0 0 12px rgba(173,198,255,0.3)' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#adc6ff] iris-pulse" />
        RESOLVED
      </motion.span>
    )
  }
  return (
    <motion.span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#ffb95f]/10 border border-[#ffb95f]/20 text-[#ffb95f] font-mono text-[9px] tracking-[0.08em] uppercase glow-amber"
      whileHover={{ scale: 1.05, boxShadow: '0 0 12px rgba(255,185,95,0.3)' }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#ffb95f] iris-pulse" />
      AMBIGUOUS
    </motion.span>
  )
}

// ── Confidence mini-bar ───────────────────────────────────────────────────
function ConfidenceMini({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-[#333538] rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}60` }}
        />
      </div>
      <span className="font-mono text-[11px] text-[#e2e2e6] shrink-0 tabular-nums">
        {value.toFixed(1)}%
      </span>
    </div>
  )
}

// ── Cryptographic hash display ───────────────────────────────────────────
// Hash is stable per record id — use useMemo keyed on id to avoid re-generating on parent re-render
function HashChip({ seed }: { seed: string }) {
  // Derive a deterministic-looking hex string from the seed string
  const hash = useMemo(() => {
    let n = 0
    for (let i = 0; i < seed.length; i++) n = (n * 31 + seed.charCodeAt(i)) >>> 0
    return Array.from({ length: 6 }, (_, i) => (((n >>> (i * 4)) ^ (i * 0x9e37)) & 0xff)
      .toString(16).padStart(2, '0')).join(':')
  }, [seed])
  return (
    <span className="font-mono text-[9px] text-[#424754] hidden xl:block truncate max-w-[80px]" title={hash}>
      {hash}
    </span>
  )
}

// ── Staggered row entrance animation ────────────────────────────────────
const rowVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: (i: number) => ({
    opacity: 1, x: 0,
    transition: { duration: 0.35, delay: i * 0.06, ease: [0.34, 1.56, 0.64, 1] as const },
  }),
  exit: { opacity: 0, x: 12, transition: { duration: 0.2 } },
}

// ── Main component ──────────────────────────────────────────────────────────
export function AuditLog() {
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [hoveredRow, setHoveredRow] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return AUDIT_RECORDS.filter((r) => {
      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'CONFIRMED' && r.status === 'RESOLVED') ||
        (filter === 'AMBIGUOUS' && r.status === 'AMBIGUOUS')
      const matchesSearch =
        search === '' ||
        r.candidateName.toLowerCase().includes(search.toLowerCase()) ||
        r.interviewId.toLowerCase().includes(search.toLowerCase())
      return matchesFilter && matchesSearch
    })
  }, [filter, search])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="flex-1 flex flex-col bg-[#111316] overflow-hidden">
      {/* Top search bar */}
      <motion.div
        className="hidden md:flex items-center justify-between px-8 h-16 border-b border-[#424754] bg-[#111316] shrink-0"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="relative w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8c909f] text-[20px]">
            search
          </span>
          <input
            type="text"
            placeholder="Search ID, Candidate, or Analyst..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full bg-[#00000033] border border-[#424754] rounded py-1.5 pl-10 pr-4 text-[#e2e2e6] font-mono text-[12px] focus:border-[#adc6ff] focus:outline-none transition-colors placeholder-[#8c909f]"
          />
        </div>
        <div className="flex items-center gap-1">
          {(['settings', 'help', 'account_circle'] as const).map((icon) => (
            <motion.button
              key={icon}
              className="p-2 rounded hover:bg-white/5 text-[#8c909f] hover:text-[#e2e2e6] transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <span className="material-symbols-outlined text-[22px]">{icon}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>

      <div className="flex-1 overflow-y-auto px-6 md:px-8 py-6">
        {/* Page header + filters */}
        <motion.div
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <h2 className="text-[28px] font-bold text-[#e2e2e6] leading-none mb-1.5 glitch">Audit Log</h2>
            <p className="text-[13px] text-[#8c909f] max-w-lg">
              Historical record of all resolved and ambiguous identities. Data is immutable and cryptographically signed.
            </p>
            <div className="mt-3 flex items-center gap-2 font-mono text-[10px] text-[#424754]">
              <span className="material-symbols-outlined text-[12px]">lock</span>
              <span>CHAIN-SIGNED · SHA-256 · APPEND-ONLY</span>
            </div>
          </div>
          <div className="flex gap-1 bg-[#1e2023] border border-[#424754] p-1 rounded-lg self-start">
            {(['ALL', 'CONFIRMED', 'AMBIGUOUS'] as StatusFilter[]).map((f) => (
              <motion.button
                key={f}
                onClick={() => { setFilter(f); setPage(1) }}
                className={cn(
                  'px-4 py-1.5 rounded font-mono text-[10px] tracking-[0.08em] uppercase transition-colors flex items-center gap-1.5 relative',
                  filter === f ? 'text-[#e2e2e6]' : 'text-[#8c909f] hover:text-[#e2e2e6]'
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                {filter === f && (
                  <motion.div
                    layoutId="filter-pill"
                    className="absolute inset-0 bg-[#333538] border border-[#424754] rounded"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {f === 'CONFIRMED' && <span className="w-1.5 h-1.5 rounded-full bg-[#adc6ff]" />}
                  {f === 'AMBIGUOUS' && <span className="w-1.5 h-1.5 rounded-full bg-[#ffb95f]" />}
                  {f}
                </span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Table */}
        <motion.div
          className="bg-[#1a1c1f] border border-[#424754] rounded-lg overflow-hidden"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-[#333538] border-b border-[#424754]">
            {['INTERVIEW ID', 'TIMESTAMP', 'CANDIDATE', 'STATUS', 'CONFIDENCE', 'ACTION'].map((h, i) => (
              <div
                key={h}
                className={cn(
                  'font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]',
                  i === 0 ? 'col-span-2' :
                  i === 1 ? 'col-span-3' :
                  i === 2 ? 'col-span-3' :
                  i === 3 ? 'col-span-2' :
                  i === 4 ? 'col-span-1' :
                  'col-span-1 text-right'
                )}
              >
                {h}
              </div>
            ))}
          </div>

          {/* Rows */}
          <div className="divide-y divide-[#424754]">
            <AnimatePresence mode="popLayout">
              {paginated.map((record, i) => {
                const color = record.status === 'RESOLVED' ? '#adc6ff' : '#ffb95f'
                const isHovered = hoveredRow === record.id
                return (
                  <motion.div
                    key={record.id}
                    custom={i}
                    variants={rowVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="grid grid-cols-12 gap-4 px-6 py-4 items-center cursor-pointer border-l-2 border-transparent transition-colors"
                    style={isHovered ? { borderLeftColor: color, backgroundColor: 'rgba(255,255,255,0.022)' } : {}}
                    onHoverStart={() => setHoveredRow(record.id)}
                    onHoverEnd={() => setHoveredRow(null)}
                    whileHover={{ x: 2 }}
                  >
                    <div className="col-span-2 font-mono text-[12px] text-[#e2e2e6]">{record.interviewId}</div>
                    <div className="col-span-3 font-mono text-[12px] text-[#8c909f]">{record.timestamp}</div>
                    <div className="col-span-3 flex items-center gap-2">
                      <motion.div
                        className="w-6 h-6 rounded bg-[#1e2023] border border-[#424754] overflow-hidden shrink-0 flex items-center justify-center"
                        whileHover={{ scale: 1.15, borderColor: color }}
                      >
                        {record.candidatePhoto ? (
                          <img src={record.candidatePhoto} alt={`${record.candidateName} photo`} className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-[#424754] text-[14px]">person</span>
                        )}
                      </motion.div>
                      <span className="text-[13px] text-[#e2e2e6] truncate">{record.candidateName}</span>
                    </div>
                    <div className="col-span-2">
                      <StatusBadge status={record.status} />
                    </div>
                    <div className="col-span-1">
                      <ConfidenceMini value={record.confidence} color={color} />
                    </div>
                    <div className="col-span-1 flex justify-end items-center gap-2">
                      <HashChip seed={record.id} />
                      <motion.button
                        className="text-[#8c909f] hover:text-[#adc6ff] transition-colors"
                        whileHover={{ scale: 1.2, rotate: 5 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <span className="material-symbols-outlined text-[20px]">account_tree</span>
                      </motion.button>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>

            {paginated.length === 0 && (
              <motion.div
                className="px-6 py-8 text-center text-[#8c909f] font-mono text-[12px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                No records match the current filter.
              </motion.div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-[#424754] bg-[#1a1c1f]">
            <span className="font-mono text-[11px] text-[#8c909f]">
              Showing {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} records
            </span>
            <div className="flex items-center gap-1">
              <motion.button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1 text-[#8c909f] hover:text-[#e2e2e6] disabled:opacity-30 hover:bg-white/5 rounded transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <span className="material-symbols-outlined text-[20px]">chevron_left</span>
              </motion.button>
              <span className="font-mono text-[11px] text-[#8c909f] px-2">
                {page} / {Math.max(1, totalPages)}
              </span>
              <motion.button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1 text-[#8c909f] hover:text-[#e2e2e6] disabled:opacity-30 hover:bg-white/5 rounded transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <span className="material-symbols-outlined text-[20px]">chevron_right</span>
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
