'use client'

import { useState, useMemo } from 'react'
import { useIRIS } from '@/lib/iris-context'
import { cn } from '@/lib/utils'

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
    id: 'r-1',
    interviewId: 'IR-992-A',
    timestamp: '2023-10-27 14:32Z',
    candidateName: 'Elias Vance',
    candidatePhoto:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDfUWXLjD9TK23PdycQ6m95wi5Hp98FAaE9vgoIQtBbtGYi09rhwIBFaS2XOvkglXGb9WoRtGMqsl7s6gYvRiD9zZNfy3sTsEStbqC6V8CSUGHykVN0xqE-1ck5zW0LBWVonGRmO72yM38h5yAYvKuVog-jw8MPVGcPffa6I5-mxwmrmAYYcnsTP3PiHBSlrZHEsQlxn6LJ05d8WJGcuzONn0gU72QRG1xlWslpXTEUbs-Be8F_dLqj',
    status: 'RESOLVED',
    confidence: 94.2,
  },
  {
    id: 'r-2',
    interviewId: 'IR-991-B',
    timestamp: '2023-10-27 11:15Z',
    candidateName: 'Unknown Subject 4',
    status: 'AMBIGUOUS',
    confidence: 42.8,
  },
  {
    id: 'r-3',
    interviewId: 'IR-988-X',
    timestamp: '2023-10-26 09:05Z',
    candidateName: 'Sarah Jenkins',
    candidatePhoto:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDfUWXLjD9TK23PdycQ6m95wi5Hp98FAaE9vgoIQtBbtGYi09rhwIBFaS2XOvkglXGb9WoRtGMqsl7s6gYvRiD9zZNfy3sTsEStbqC6V8CSUGHykVN0xqE-1ck5zW0LBWVonGRmO72yM38h5yAYvKuVog-jw8MPVGcPffa6I5-mxwmrmAYYcnsTP3PiHBSlrZHEsQlxn6LJ05d8WJGcuzONn0gU72QRG1xlWslpXTEUbs-Be8F_dLqj',
    status: 'RESOLVED',
    confidence: 88.5,
  },
  {
    id: 'r-4',
    interviewId: 'IR-987-C',
    timestamp: '2023-10-25 16:48Z',
    candidateName: 'Marcus Webb',
    status: 'RESOLVED',
    confidence: 96.1,
  },
  {
    id: 'r-5',
    interviewId: 'IR-985-D',
    timestamp: '2023-10-25 10:22Z',
    candidateName: 'Unknown Subject 2',
    status: 'AMBIGUOUS',
    confidence: 51.3,
  },
  {
    id: 'r-6',
    interviewId: 'IR-984-A',
    timestamp: '2023-10-24 14:00Z',
    candidateName: 'Priya Nair',
    status: 'RESOLVED',
    confidence: 91.7,
  },
]

const PAGE_SIZE = 5

function StatusBadge({ status }: { status: 'RESOLVED' | 'AMBIGUOUS' }) {
  if (status === 'RESOLVED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#adc6ff]/10 border border-[#adc6ff]/20 text-[#adc6ff] font-mono text-[9px] tracking-[0.08em] uppercase glow-blue">
        <span className="w-1.5 h-1.5 rounded-full bg-[#adc6ff]" />
        RESOLVED
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#ffb95f]/10 border border-[#ffb95f]/20 text-[#ffb95f] font-mono text-[9px] tracking-[0.08em] uppercase glow-amber">
      <span className="w-1.5 h-1.5 rounded-full bg-[#ffb95f]" />
      AMBIGUOUS
    </span>
  )
}

export function AuditLog() {
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { state } = useIRIS()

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
      <div className="hidden md:flex items-center justify-between px-8 h-16 border-b border-[#424754] bg-[#111316] shrink-0">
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
            <button key={icon} className="p-2 rounded hover:bg-white/5 text-[#8c909f] hover:text-[#e2e2e6] transition-colors">
              <span className="material-symbols-outlined text-[22px]">{icon}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 md:px-8 py-6">
        {/* Page header + filters */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-[28px] font-bold text-[#e2e2e6] leading-none mb-1.5">Audit Log</h2>
            <p className="text-[13px] text-[#8c909f] max-w-lg">
              Historical record of all resolved and ambiguous identities. Data is immutable and cryptographically
              signed.
            </p>
          </div>
          <div className="flex gap-1 bg-[#1e2023] border border-[#424754] p-1 rounded-lg self-start">
            {(['ALL', 'CONFIRMED', 'AMBIGUOUS'] as StatusFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => { setFilter(f); setPage(1) }}
                className={cn(
                  'px-4 py-1.5 rounded font-mono text-[10px] tracking-[0.08em] uppercase transition-colors flex items-center gap-1.5',
                  filter === f
                    ? 'bg-[#333538] text-[#e2e2e6] border border-[#424754]'
                    : 'text-[#8c909f] hover:text-[#e2e2e6] hover:bg-white/5'
                )}
              >
                {f === 'CONFIRMED' && <span className="w-1.5 h-1.5 rounded-full bg-[#adc6ff]" />}
                {f === 'AMBIGUOUS' && <span className="w-1.5 h-1.5 rounded-full bg-[#ffb95f]" />}
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-[#1a1c1f] border border-[#424754] rounded-lg overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-[#333538] border-b border-[#424754]">
            <div className="col-span-2 font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">
              INTERVIEW ID
            </div>
            <div className="col-span-3 font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">
              TIMESTAMP
            </div>
            <div className="col-span-3 font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">
              CANDIDATE
            </div>
            <div className="col-span-2 font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">STATUS</div>
            <div className="col-span-1 font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f]">
              CONFIDENCE
            </div>
            <div className="col-span-1 font-mono text-[9px] tracking-[0.1em] uppercase text-[#8c909f] text-right">
              ACTION
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-[#424754]">
            {paginated.map((record) => (
              <div
                key={record.id}
                className="grid grid-cols-12 gap-4 px-6 py-4 items-center table-row-hover transition-all cursor-pointer border-l-2 border-transparent"
              >
                <div className="col-span-2 font-mono text-[12px] text-[#e2e2e6]">{record.interviewId}</div>
                <div className="col-span-3 font-mono text-[12px] text-[#8c909f]">{record.timestamp}</div>
                <div className="col-span-3 flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-[#1e2023] border border-[#424754] overflow-hidden shrink-0 flex items-center justify-center">
                    {record.candidatePhoto ? (
                      <img
                        src={record.candidatePhoto}
                        alt={`${record.candidateName} photo`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="material-symbols-outlined text-[#424754] text-[14px]">person</span>
                    )}
                  </div>
                  <span className="text-[13px] text-[#e2e2e6] truncate">{record.candidateName}</span>
                </div>
                <div className="col-span-2">
                  <StatusBadge status={record.status} />
                </div>
                <div className="col-span-1 flex items-center gap-2">
                  <div className="w-full h-1.5 bg-[#333538] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${record.confidence}%`,
                        backgroundColor: record.status === 'RESOLVED' ? '#adc6ff' : '#ffb95f',
                      }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-[#e2e2e6] shrink-0">{record.confidence.toFixed(1)}%</span>
                </div>
                <div className="col-span-1 flex justify-end">
                  <button className="text-[#8c909f] hover:text-[#adc6ff] transition-colors">
                    <span className="material-symbols-outlined text-[20px]">account_tree</span>
                  </button>
                </div>
              </div>
            ))}

            {paginated.length === 0 && (
              <div className="px-6 py-8 text-center text-[#8c909f] font-mono text-[12px]">
                No records match the current filter.
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-[#424754] bg-[#1a1c1f]">
            <span className="font-mono text-[11px] text-[#8c909f]">
              Showing {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} records
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1 text-[#8c909f] hover:text-[#e2e2e6] disabled:opacity-30 hover:bg-white/5 rounded transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">chevron_left</span>
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1 text-[#8c909f] hover:text-[#e2e2e6] disabled:opacity-30 hover:bg-white/5 rounded transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
