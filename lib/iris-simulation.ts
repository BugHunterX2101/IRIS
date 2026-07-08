'use client'

// ─── IRIS Real-Time Simulation Engine ───────────────────────────────────────
// Simulates a live Bayesian belief engine updating participant states,
// transcript anomalies, and inference signals in real time.

export type AnomalyType = 'CONTRADICTION' | 'EVASION' | 'TECHNICAL_CROSS_REF' | 'NONE'
export type CandidateState = 'BOOTSTRAPPING' | 'HYPOTHESIS' | 'CONFIRMED' | 'AMBIGUOUS' | 'NO_CANDIDATE'
export type LogLevel = 'INFO' | 'WARN' | 'TRACE' | 'ERROR'

export interface TranscriptEntry {
  id: string
  speaker: 'SUBJ-01' | 'INTV-01'
  text: string
  timestamp: string
  anomaly: AnomalyType
  anomalyNote?: string
  microExpression?: string
  vocalTension?: string
  crossRef?: string
}

export interface Participant {
  id: string
  label: string
  confidence: number
  lastSeen: string
  isCandidate: boolean
  rejected?: boolean
}

export interface IngestionLog {
  id: string
  level: LogLevel
  message: string
  timestamp: string
}

export interface IRISState {
  // Global metrics
  globalConfidence: number
  globalEntropy: number
  resolutionConfidence: number
  candidateState: CandidateState
  cumulativeLR: number
  recordingTime: string

  // Tiers
  tier1LR: number
  tier2LR: number
  tier3LR: number

  // Participants
  participants: Participant[]

  // Live transcript
  transcript: TranscriptEntry[]

  // Ingestion logs
  ingestionLogs: IngestionLog[]

  // BPM / Temp for subject
  bpm: number
  bodyTemp: number

  // Bayesian inference progress bar
  bayesianProgress: number

  // Deduction path
  tier1Signal: string
  tier1Note: string
  tier2Signal: string
  tier2Note: string
  tier3Signal: string
  tier3Note: string
  resolutionNote: string
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

const transcriptPool: Omit<TranscriptEntry, 'id' | 'timestamp'>[] = [
  {
    speaker: 'SUBJ-01',
    text: '"I was never alone in the server room."',
    anomaly: 'CONTRADICTION',
    anomalyNote: 'Conflicts with prior statement at 13:42:15',
  },
  {
    speaker: 'SUBJ-01',
    text: '"I don\'t recall the exact sequence of events regarding the server transfer."',
    anomaly: 'EVASION',
    microExpression: 'FEAR',
    vocalTension: '+12%',
  },
  {
    speaker: 'INTV-01',
    text: '"Let\'s go back to Tuesday. The logs show an authorization from your terminal."',
    anomaly: 'NONE',
  },
  {
    speaker: 'SUBJ-01',
    text: '"The encryption protocol was standard AES-256, implemented via the legacy node."',
    anomaly: 'TECHNICAL_CROSS_REF',
    crossRef: 'Matches system architecture spec',
  },
  {
    speaker: 'INTV-01',
    text: '"Can you clarify the timeline of the deployment?"',
    anomaly: 'NONE',
  },
  {
    speaker: 'SUBJ-01',
    text: '"My access credentials were valid at 14:00, I can confirm that."',
    anomaly: 'NONE',
  },
  {
    speaker: 'INTV-01',
    text: '"Tell me about your role during the incident window."',
    anomaly: 'NONE',
  },
  {
    speaker: 'SUBJ-01',
    text: '"In my experience with distributed systems, that kind of handshake failure is unusual."',
    anomaly: 'NONE',
  },
  {
    speaker: 'SUBJ-01',
    text: '"I documented the change request — it should be in the ticketing system."',
    anomaly: 'CONTRADICTION',
    anomalyNote: 'No change request found in system logs for that date',
  },
  {
    speaker: 'INTV-01',
    text: '"We\'re looking at you specifically because the audit trail ends at your session."',
    anomaly: 'NONE',
  },
  {
    speaker: 'SUBJ-01',
    text: '"The TLS handshake I initiated was standard procedure, nothing out of the ordinary."',
    anomaly: 'EVASION',
    microExpression: 'CONTEMPT',
    vocalTension: '+8%',
  },
]

const ingestionLogPool: Omit<IngestionLog, 'id' | 'timestamp'>[] = [
  { level: 'INFO', message: 'Belief update: P-03 +0.4%' },
  { level: 'WARN', message: 'Packet sniff match: TLS handshake signature...' },
  { level: 'TRACE', message: 'Analyzing ambient RF noise floor...' },
  { level: 'INFO', message: 'Spatial triangulation locked. Error margin < 0.5m.' },
  { level: 'WARN', message: 'Anomalous latency spike detected on node 4.' },
  { level: 'INFO', message: 'Voiceprint consistency: 97.3% — STABLE' },
  { level: 'TRACE', message: 'Interaction graph update: P-03 response ratio → 0.86' },
  { level: 'INFO', message: 'Q&A role classifier: ANSWERER (conf 0.94)' },
  { level: 'WARN', message: 'Geo-velocity flag: proximity anomaly logged.' },
  { level: 'INFO', message: 'KBA challenge response validated: 18/21 correct' },
  { level: 'ERROR', message: 'Signal timeout on tier-2 screen-share probe' },
  { level: 'INFO', message: 'Belief update: P-01 −0.3%' },
  { level: 'TRACE', message: 'Name fuzzy match: "MacBook Pro" → device class detected, weight suppressed' },
  { level: 'INFO', message: 'Cumulative LR updated: +22.6 nats' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function padTime(n: number) {
  return String(n).padStart(2, '0')
}

function formatTimestamp(offset: number = 0): string {
  const now = new Date(Date.now() - offset)
  return `${padTime(now.getHours())}:${padTime(now.getMinutes())}:${padTime(now.getSeconds())}`
}

function formatRecordingTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${padTime(h)}:${padTime(m)}:${padTime(s)}`
}

let _transcriptIndex = 0
let _ingestionIndex = 0
let _entryId = 1000

// ─── Initial State ────────────────────────────────────────────────────────────

export function createInitialState(): IRISState {
  return {
    globalConfidence: 84,
    globalEntropy: 0.142,
    resolutionConfidence: 94.8,
    candidateState: 'CONFIRMED',
    cumulativeLR: 22.6,
    recordingTime: '00:42:15',
    tier1LR: 4.2,
    tier2LR: 2.8,
    tier3LR: 15.6,
    participants: [
      {
        id: 'P-03',
        label: 'MacBook Pro (16-inch, M2 Max)',
        confidence: 91.4,
        lastSeen: 'T-00:02:14',
        isCandidate: true,
      },
      { id: 'P-01', label: 'Generic Android Device', confidence: 12.4, lastSeen: 'T-00:04:30', isCandidate: false },
      { id: 'P-02', label: 'Smart TV (LG)', confidence: 3.1, lastSeen: 'T-00:06:10', isCandidate: false },
      {
        id: 'P-04',
        label: 'Unknown Wearable',
        confidence: 0.4,
        lastSeen: 'T-00:12:00',
        isCandidate: false,
        rejected: true,
      },
    ],
    transcript: [
      {
        id: 'e-1',
        speaker: 'SUBJ-01',
        text: '"I was never alone in the server room."',
        timestamp: '14:05:30',
        anomaly: 'CONTRADICTION',
        anomalyNote: 'Conflicts with prior statement at 13:42:15',
      },
      {
        id: 'e-2',
        speaker: 'SUBJ-01',
        text: '"I don\'t recall the exact sequence of events regarding the server transfer."',
        timestamp: '14:02:11',
        anomaly: 'EVASION',
        microExpression: 'FEAR',
        vocalTension: '+12%',
      },
      {
        id: 'e-3',
        speaker: 'INTV-01',
        text: '"Let\'s go back to Tuesday. The logs show an authorization from your terminal."',
        timestamp: '14:01:45',
        anomaly: 'NONE',
      },
      {
        id: 'e-4',
        speaker: 'SUBJ-01',
        text: '"The encryption protocol was standard AES-256, implemented via the legacy node."',
        timestamp: '14:00:22',
        anomaly: 'TECHNICAL_CROSS_REF',
        crossRef: 'Matches system architecture spec',
      },
      {
        id: 'e-5',
        speaker: 'INTV-01',
        text: '"Can you clarify the timeline of the deployment?"',
        timestamp: '13:59:10',
        anomaly: 'NONE',
      },
    ],
    ingestionLogs: [
      { id: 'l-1', level: 'WARN', message: 'Packet sniff match: TLS handshake signature...', timestamp: '14:05:28' },
      { id: 'l-2', level: 'INFO', message: 'Belief update: P-03 +0.4%', timestamp: '14:05:25' },
      { id: 'l-3', level: 'TRACE', message: 'Analyzing ambient RF noise floor...', timestamp: '14:05:20' },
      {
        id: 'l-4',
        level: 'INFO',
        message: 'Spatial triangulation locked. Error margin < 0.5m.',
        timestamp: '14:05:15',
      },
      {
        id: 'l-5',
        level: 'WARN',
        message: 'Anomalous latency spike detected on node 4.',
        timestamp: '14:05:10',
      },
    ],
    bpm: 88,
    bodyTemp: 37.2,
    bayesianProgress: 91,
    tier1Signal: 'Key Stroke Dynamics Match',
    tier1Note: 'Typing cadence on authentication form matched historical profile SUB-899. Variance within acceptable threshold (0.04s).',
    tier2Signal: 'Geo-Velocity Irregularity',
    tier2Note: 'Login attempt from IP proxy followed physical transaction by 45 mins. Impossible travel speed detected. Flagged for review.',
    tier3Signal: 'Challenge Response',
    tier3Note: 'Answered 18/21 dynamic KBA questions correctly within expected timeframes. Strong positive identity correlation.',
    resolutionNote: 'High confidence score driven by Tier 3 validation overrides Tier 2 temporal anomaly.',
  }
}

// ─── Tick update ─────────────────────────────────────────────────────────────

export function tickUpdate(prev: IRISState, elapsedSeconds: number): IRISState {
  const next = { ...prev }

  // Update recording timer
  const recParts = prev.recordingTime.split(':').map(Number)
  const totalSec = recParts[0] * 3600 + recParts[1] * 60 + recParts[2] + 1
  next.recordingTime = formatRecordingTime(totalSec)

  // Jitter BPM ±2
  next.bpm = Math.min(110, Math.max(72, prev.bpm + (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 3)))

  // Jitter body temp ±0.1
  next.bodyTemp = parseFloat((prev.bodyTemp + (Math.random() > 0.5 ? 0.1 : -0.1)).toFixed(1))
  next.bodyTemp = Math.min(38.5, Math.max(36.5, next.bodyTemp))

  // Drift global confidence ±0.5
  next.globalConfidence = Math.min(99, Math.max(55, prev.globalConfidence + (Math.random() - 0.48) * 1.2))
  next.globalConfidence = parseFloat(next.globalConfidence.toFixed(1))

  // Drift entropy
  next.globalEntropy = parseFloat(
    Math.min(0.8, Math.max(0.05, prev.globalEntropy + (Math.random() - 0.5) * 0.01)).toFixed(3)
  )

  // Drift resolution confidence
  next.resolutionConfidence = Math.min(99.9, Math.max(70, prev.resolutionConfidence + (Math.random() - 0.48) * 0.8))
  next.resolutionConfidence = parseFloat(next.resolutionConfidence.toFixed(1))

  // Drift P-03 confidence
  const updatedParticipants = prev.participants.map((p) => {
    if (p.id === 'P-03') {
      const newConf = Math.min(99, Math.max(80, p.confidence + (Math.random() - 0.45) * 1.0))
      return { ...p, confidence: parseFloat(newConf.toFixed(1)), lastSeen: 'T-00:00:' + padTime(Math.floor(Math.random() * 30)) }
    }
    return p
  })
  next.participants = updatedParticipants

  // Drift Bayesian progress
  next.bayesianProgress = Math.min(99, Math.max(75, prev.bayesianProgress + (Math.random() - 0.45) * 1.5))
  next.bayesianProgress = parseFloat(next.bayesianProgress.toFixed(1))

  // Drift cumulative LR
  next.cumulativeLR = parseFloat(
    Math.min(30, Math.max(18, prev.cumulativeLR + (Math.random() - 0.48) * 0.3)).toFixed(1)
  )

  // Every ~4 seconds add a new transcript entry
  if (elapsedSeconds % 4 === 0) {
    const template = transcriptPool[_transcriptIndex % transcriptPool.length]
    _transcriptIndex++
    const newEntry: TranscriptEntry = {
      ...template,
      id: `e-${_entryId++}`,
      timestamp: formatTimestamp(0),
    }
    next.transcript = [newEntry, ...prev.transcript].slice(0, 12)
  }

  // Every ~2 seconds add a new ingestion log
  if (elapsedSeconds % 2 === 0) {
    const template = ingestionLogPool[_ingestionIndex % ingestionLogPool.length]
    _ingestionIndex++
    const newLog: IngestionLog = {
      ...template,
      id: `l-${_entryId++}`,
      timestamp: formatTimestamp(0),
    }
    next.ingestionLogs = [newLog, ...prev.ingestionLogs].slice(0, 8)
  }

  return next
}
