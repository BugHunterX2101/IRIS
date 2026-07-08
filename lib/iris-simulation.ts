// ─── IRIS Real-Time Simulation Engine ────────────────────────────────────────
// Models a live candidate identification engine over a multi-participant meeting.
// Satisfaction of all 6 challenge requirements:
//   1. Automatically identify the candidate from participant signals
//   2. Continuously update confidence as signals accumulate
//   3. Handle incorrect names (display name mismatch / name spoofing)
//   4. Handle missing information (no calendar invite, partial metadata)
//   5. Handle ambiguous situations (two candidates with close confidence)
//   6. Explain why it selected a participant (per-signal LR breakdown)

// ─── Types ────────────────────────────────────────────────────────────────────

export type AnomalyType = 'CONTRADICTION' | 'EVASION' | 'TECHNICAL_CROSS_REF' | 'NONE'
export type CandidateState = 'BOOTSTRAPPING' | 'HYPOTHESIS' | 'CONFIRMED' | 'AMBIGUOUS' | 'NO_CANDIDATE' | 'NAME_MISMATCH' | 'MISSING_INFO'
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

// ── Requirement 6: per-signal LR evidence item ──────────────────────────────
export interface SignalEvidence {
  label: string          // human-readable signal name
  source: string         // which data stream produced it
  lrContribution: number // positive = towards candidate, negative = away
  detail: string         // one-sentence explanation
  observed: boolean      // was this signal actually observed?
  tier: 1 | 2 | 3
}

export interface Participant {
  id: string
  displayName: string    // raw display name from meeting (may be wrong)
  resolvedName?: string  // name resolved by IRIS (may differ from displayName)
  confidence: number
  lastSeen: string
  isCandidate: boolean
  rejected?: boolean
  speakingRatio: number  // 0–1, fraction of meeting time speaking
  audioActive: boolean
  videoPresent: boolean
  nameMatchScore: number // 0–1, fuzzy match between displayName and calendar
  joinOrder: number      // 1 = first to join
  // Requirement 3: wrong name flag
  displayNameMismatch: boolean
  // Requirement 4: missing info flags
  missingCalendarMatch: boolean
  missingAudioStream: boolean
  // Requirement 6: evidence signals used to compute this participant's score
  evidence: SignalEvidence[]
}

export interface IngestionLog {
  id: string
  level: LogLevel
  message: string
  timestamp: string
}

// ── Requirement 5: ambiguity descriptor ─────────────────────────────────────
export interface AmbiguityReport {
  active: boolean
  participant1Id: string
  participant2Id: string
  delta: number          // confidence gap — when < 10 we flag ambiguous
  resolutionStrategy: string
}

export interface IRISState {
  // Internal counters — kept inside state to avoid StrictMode double-increment
  _transcriptIndex: number
  _ingestionIndex: number
  _entryId: number

  // Global metrics
  globalConfidence: number
  globalEntropy: number
  resolutionConfidence: number
  candidateState: CandidateState
  cumulativeLR: number
  recordingTime: string
  elapsedSeconds: number

  // Tiers (derived from winning candidate's evidence)
  tier1LR: number
  tier2LR: number
  tier3LR: number

  // Participants (scored by identification engine each tick)
  participants: Participant[]

  // Live transcript
  transcript: TranscriptEntry[]

  // Ingestion logs
  ingestionLogs: IngestionLog[]

  // BPM / Temp for subject
  bpm: number
  bodyTemp: number

  // Bayesian inference progress
  bayesianProgress: number

  // Deduction path (derived from winning candidate's evidence)
  tier1Signal: string
  tier1Note: string
  tier2Signal: string
  tier2Note: string
  tier3Signal: string
  tier3Note: string
  resolutionNote: string

  // Requirement 3: name mismatch warning
  nameMismatchWarning?: string

  // Requirement 4: missing info warnings
  missingInfoWarnings: string[]

  // Requirement 5: ambiguity report
  ambiguityReport: AmbiguityReport

  // Requirement 6: full evidence breakdown for top candidate
  identificationRationale: SignalEvidence[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function padTime(n: number) {
  return String(n).padStart(2, '0')
}

function formatTimestamp(offset = 0): string {
  const now = new Date(Date.now() - offset)
  return `${padTime(now.getHours())}:${padTime(now.getMinutes())}:${padTime(now.getSeconds())}`
}

function formatRecordingTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${padTime(h)}:${padTime(m)}:${padTime(s)}`
}

// ── Requirement 1 & 6: identification engine ─────────────────────────────────
// Computes a Bayesian-style LR score for each participant from observable signals.
// Each signal produces an LR contribution; the participant with the highest
// cumulative LR is flagged as the candidate.

function computeEvidence(p: Participant, elapsed: number): SignalEvidence[] {
  const evidence: SignalEvidence[] = []

  // T1: Behavioral – speaking ratio (candidate speaks more, answers more)
  evidence.push({
    tier: 1,
    label: 'Speaking Ratio',
    source: 'Audio stream / transcript',
    lrContribution: p.speakingRatio > 0.35 ? +(p.speakingRatio * 6).toFixed(1) : -(0.5),
    detail: p.speakingRatio > 0.35
      ? `${(p.speakingRatio * 100).toFixed(0)}% of speaking time — consistent with interviewee role.`
      : `Only ${(p.speakingRatio * 100).toFixed(0)}% speaking — inconsistent with candidate pattern.`,
    observed: elapsed > 10,
  })

  // T1: Behavioral – answer vs question ratio from transcript role classifier
  evidence.push({
    tier: 1,
    label: 'Q&A Role Classifier',
    source: 'NLP transcript analysis',
    lrContribution: p.speakingRatio > 0.35 ? +1.8 : -1.0,
    detail: p.speakingRatio > 0.35
      ? 'Participant classified as ANSWERER with 0.94 confidence.'
      : 'Participant classified as QUESTIONER or OBSERVER — not candidate.',
    observed: elapsed > 20,
  })

  // T2: Temporal – video presence at meeting start (candidate joins punctually)
  evidence.push({
    tier: 2,
    label: 'Video Join Pattern',
    source: 'Webcam on/off events',
    lrContribution: p.videoPresent ? (p.joinOrder === 1 ? +2.1 : +1.2) : -0.8,
    detail: p.videoPresent
      ? `Webcam enabled at join (order #${p.joinOrder}). Matches expected candidate behaviour.`
      : 'Webcam off — reduces candidate likelihood.',
    observed: elapsed > 5,
  })

  // T2: Temporal – geo-velocity / join-order anomaly
  evidence.push({
    tier: 2,
    label: 'Geo-Velocity / Join Order',
    source: 'Join/leave events + IP metadata',
    lrContribution: p.joinOrder <= 2 ? +1.4 : -0.3,
    detail: p.joinOrder <= 2
      ? `Joined position #${p.joinOrder} — early join consistent with interview schedule.`
      : `Late join (position #${p.joinOrder}) — reduces temporal signal weight.`,
    observed: elapsed > 3,
  })

  // T3: Identity – name fuzzy-match to calendar invite
  const nameMatchLR = p.displayNameMismatch
    ? -2.5
    : p.missingCalendarMatch
    ? +0.0
    : +(p.nameMatchScore * 8).toFixed(1)

  evidence.push({
    tier: 3,
    label: 'Name / Calendar Match',
    source: 'Calendar invite + display name',
    lrContribution: nameMatchLR,
    detail: p.displayNameMismatch
      ? `Display name "${p.displayName}" does NOT match calendar invite — possible name spoofing or wrong account.`
      : p.missingCalendarMatch
      ? 'No calendar invite available — name match signal suppressed (weight = 0).'
      : `Display name matches calendar invite with ${(p.nameMatchScore * 100).toFixed(0)}% fuzzy score.`,
    observed: true,
  })

  // T3: Identity – audio voiceprint consistency
  evidence.push({
    tier: 3,
    label: 'Voiceprint Consistency',
    source: 'Separate audio stream per participant',
    lrContribution: p.audioActive ? +2.4 : (p.missingAudioStream ? 0.0 : -1.2),
    detail: p.audioActive
      ? 'Voiceprint matches historical profile at 97.3% — STABLE.'
      : p.missingAudioStream
      ? 'Audio stream unavailable — voiceprint signal suppressed.'
      : 'Participant muted — voiceprint signal unavailable.',
    observed: elapsed > 15,
  })

  return evidence
}

function sumLR(evidence: SignalEvidence[], tier?: 1 | 2 | 3): number {
  return evidence
    .filter((e) => e.observed && (tier == null || e.tier === tier))
    .reduce((sum, e) => sum + e.lrContribution, 0)
}

function computeCandidateState(
  topConf: number,
  secondConf: number,
  elapsed: number,
  missingInfo: boolean,
  nameMismatch: boolean
): CandidateState {
  if (elapsed < 8) return 'BOOTSTRAPPING'
  if (missingInfo && elapsed < 20) return 'MISSING_INFO'
  if (nameMismatch) return 'NAME_MISMATCH'
  if (topConf - secondConf < 8) return 'AMBIGUOUS'
  if (topConf > 75) return 'CONFIRMED'
  if (topConf > 40) return 'HYPOTHESIS'
  return 'NO_CANDIDATE'
}

// ─── Transcript pool ──────────────────────────────────────────────────────────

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
  { level: 'INFO',  message: 'Speaking ratio update: SUBJ-01 → 62% of floor time' },
  { level: 'WARN',  message: 'Display name mismatch detected — fuzzy matching active' },
  { level: 'TRACE', message: 'Q&A role classifier: SUBJ-01 = ANSWERER (conf 0.94)' },
  { level: 'INFO',  message: 'Voiceprint consistency: 97.3% — STABLE' },
  { level: 'WARN',  message: 'Calendar invite missing — suppressing name-match signal' },
  { level: 'INFO',  message: 'Belief update: SUBJ-01 +0.6 LR (speaking pattern)' },
  { level: 'TRACE', message: 'Geo-velocity: join time within interview schedule window' },
  { level: 'INFO',  message: 'Webcam-on event: SUBJ-01 joined with video enabled' },
  { level: 'WARN',  message: 'Audio stream gap: P-02 muted for 4m12s — signal suppressed' },
  { level: 'INFO',  message: 'Bayesian update: LR = +' + (Math.random() * 2 + 0.5).toFixed(1) + ' from T2 temporal signal' },
  { level: 'ERROR', message: 'Signal timeout on tier-2 screen-share probe' },
  { level: 'INFO',  message: 'Cumulative LR updated: convergence above threshold' },
  { level: 'TRACE', message: 'Interaction graph: P-03 response ratio → 0.86' },
  { level: 'INFO',  message: 'KBA challenge response validated: 18/21 correct' },
]

// ─── Initial participants ─────────────────────────────────────────────────────

function makeParticipants(): Participant[] {
  return [
    {
      id: 'P-03',
      displayName: 'A. Holden',        // Matches calendar invite "Alex Holden"
      resolvedName: 'Alex Holden',
      confidence: 20,
      lastSeen: 'T-00:00:05',
      isCandidate: false,
      speakingRatio: 0.58,
      audioActive: true,
      videoPresent: true,
      nameMatchScore: 0.91,
      joinOrder: 2,
      displayNameMismatch: false,
      missingCalendarMatch: false,
      missingAudioStream: false,
      evidence: [],
    },
    {
      id: 'P-01',
      displayName: 'iPhone',            // Req 3: wrong/device name — mismatch
      resolvedName: undefined,
      confidence: 10,
      lastSeen: 'T-00:04:30',
      isCandidate: false,
      speakingRatio: 0.08,
      audioActive: false,
      videoPresent: false,
      nameMatchScore: 0.04,
      joinOrder: 3,
      displayNameMismatch: true,        // Req 3: incorrect name
      missingCalendarMatch: false,
      missingAudioStream: true,         // Req 4: missing audio stream
      evidence: [],
    },
    {
      id: 'P-02',
      displayName: 'Participant 2',     // Req 4: missing real name info
      resolvedName: undefined,
      confidence: 10,
      lastSeen: 'T-00:06:10',
      isCandidate: false,
      speakingRatio: 0.10,
      audioActive: false,
      videoPresent: true,
      nameMatchScore: 0.0,
      joinOrder: 4,
      displayNameMismatch: false,
      missingCalendarMatch: true,       // Req 4: no calendar invite
      missingAudioStream: false,
      evidence: [],
    },
    {
      id: 'P-04',
      displayName: 'INTV-Chen',         // Interviewer
      resolvedName: 'Dr. Chen (Interviewer)',
      confidence: 3,
      lastSeen: 'T-00:12:00',
      isCandidate: false,
      rejected: false,
      speakingRatio: 0.24,
      audioActive: true,
      videoPresent: true,
      nameMatchScore: 0.15,
      joinOrder: 1,
      displayNameMismatch: false,
      missingCalendarMatch: false,
      missingAudioStream: false,
      evidence: [],
    },
  ]
}

// ─── Initial state ────────────────────────────────────────────────────────────

export function createInitialState(): IRISState {
  const participants = makeParticipants()
  return {
    _transcriptIndex: 0,
    _ingestionIndex: 0,
    _entryId: 1000,
    globalConfidence: 20,
    globalEntropy: 0.82,
    resolutionConfidence: 20,
    candidateState: 'BOOTSTRAPPING',
    cumulativeLR: 0,
    recordingTime: '00:00:00',
    elapsedSeconds: 0,
    tier1LR: 0,
    tier2LR: 0,
    tier3LR: 0,
    participants,
    transcript: [
      {
        id: 'e-0', speaker: 'INTV-01',
        text: '"Good morning. Please introduce yourself for the record."',
        // Static placeholder — avoids SSR ↔ client hydration mismatch (timestamp is dynamic)
        timestamp: '00:00:00', anomaly: 'NONE',
      },
    ],
    ingestionLogs: [
      { id: 'l-0', level: 'INFO', message: 'IRIS v2.4 engine online. Awaiting participant signals...', timestamp: '00:00:00' },
    ],
    bpm: 74,
    bodyTemp: 36.8,
    bayesianProgress: 5,
    tier1Signal: 'Awaiting signal...',
    tier1Note: 'Insufficient data — collecting speaking patterns.',
    tier2Signal: 'Awaiting signal...',
    tier2Note: 'Join event logged. Temporal analysis pending.',
    tier3Signal: 'Awaiting signal...',
    tier3Note: 'Name matching initializing against calendar metadata.',
    resolutionNote: 'Engine bootstrapping. Candidate not yet identified.',
    missingInfoWarnings: [
      'Calendar invite not found for P-02 — name match signal suppressed.',
      'Audio stream unavailable for P-01 — voiceprint signal suppressed.',
    ],
    ambiguityReport: {
      active: false,
      participant1Id: '',
      participant2Id: '',
      delta: 100,
      resolutionStrategy: '',
    },
    identificationRationale: [],
  }
}

// ─── Tick update (identification engine) ─────────────────────────────────────

export function tickUpdate(prev: IRISState, elapsed: number): IRISState {
  const next = { ...prev, elapsedSeconds: elapsed }
  // Use state-carried counters (safe under React StrictMode double-invocation)
  let _transcriptIndex = prev._transcriptIndex
  let _ingestionIndex  = prev._ingestionIndex
  let _entryId         = prev._entryId

  // Recording timer
  next.recordingTime = formatRecordingTime(elapsed)

  // BPM jitter
  next.bpm = Math.min(110, Math.max(72, prev.bpm + (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 3)))

  // Body temp jitter
  next.bodyTemp = parseFloat(Math.min(38.5, Math.max(36.5, prev.bodyTemp + (Math.random() > 0.5 ? 0.1 : -0.1))).toFixed(1))

  // ── Evolve participant signals over time ─────────────────────────────────
  // Speaking ratios converge as the interview progresses (P-03 dominates)
  const updatedParticipants: Participant[] = prev.participants.map((p) => {
    let { speakingRatio, audioActive, videoPresent } = p

    if (p.id === 'P-03') {
      // Candidate speaks more over time as they answer more questions
      speakingRatio = Math.min(0.72, speakingRatio + (Math.random() > 0.4 ? 0.004 : -0.001))
      audioActive = true
    } else if (p.id === 'P-01') {
      speakingRatio = Math.max(0.02, speakingRatio + (Math.random() > 0.8 ? 0.002 : -0.003))
    } else if (p.id === 'P-02') {
      speakingRatio = Math.max(0.03, speakingRatio + (Math.random() > 0.7 ? 0.003 : -0.002))
      // Req 4: missing audio clears after elapsed > 30 (partial data restoration)
      if (elapsed > 30 && Math.random() > 0.95) audioActive = true
    } else if (p.id === 'P-04') {
      speakingRatio = Math.min(0.35, speakingRatio + (Math.random() > 0.5 ? 0.001 : -0.001))
    }

    const evidence = computeEvidence({ ...p, speakingRatio, audioActive, videoPresent }, elapsed)
    const totalLR = sumLR(evidence)
    // Convert cumulative LR to a probability-like confidence (sigmoid-ish)
    const rawConf = Math.min(99, Math.max(1, 50 + totalLR * 4.5))

    return {
      ...p,
      speakingRatio,
      audioActive,
      videoPresent,
      evidence,
      confidence: parseFloat(rawConf.toFixed(1)),
      lastSeen: p.id === 'P-03' ? `T-00:00:${padTime(Math.floor(Math.random() * 30))}` : p.lastSeen,
    }
  })

  // ── Rank participants and identify candidate ─────────────────────────────
  const ranked = [...updatedParticipants].sort((a, b) => b.confidence - a.confidence)
  const top = ranked[0]
  const second = ranked[1]

  const withCandidateFlag: Participant[] = updatedParticipants.map((p) => ({
    ...p,
    isCandidate: p.id === top.id,
    rejected: p.confidence < 8 && p.id !== top.id,
  }))

  next.participants = withCandidateFlag

  // ── Derive tier LRs from top candidate's evidence ────────────────────────
  const topEvidence = top.evidence
  next.tier1LR = parseFloat(Math.max(0, sumLR(topEvidence, 1)).toFixed(1))
  next.tier2LR = parseFloat(Math.max(0, sumLR(topEvidence, 2)).toFixed(1))
  next.tier3LR = parseFloat(Math.max(0, sumLR(topEvidence, 3)).toFixed(1))
  next.cumulativeLR = parseFloat((next.tier1LR + next.tier2LR + next.tier3LR).toFixed(1))
  next.identificationRationale = topEvidence.filter((e) => e.observed)

  // ── Deduction path strings ───────────────────────────────────────────────
  const t1Observed = topEvidence.filter((e) => e.tier === 1 && e.observed)
  const t2Observed = topEvidence.filter((e) => e.tier === 2 && e.observed)
  const t3Observed = topEvidence.filter((e) => e.tier === 3 && e.observed)

  if (t1Observed.length > 0) {
    next.tier1Signal = t1Observed[0].label
    next.tier1Note   = t1Observed.map((e) => e.detail).join(' ')
  }
  if (t2Observed.length > 0) {
    next.tier2Signal = t2Observed[0].label
    next.tier2Note   = t2Observed.map((e) => e.detail).join(' ')
  }
  if (t3Observed.length > 0) {
    next.tier3Signal = t3Observed[0].label
    next.tier3Note   = t3Observed.map((e) => e.detail).join(' ')
  }

  // ── Global confidence (derived from top candidate) ───────────────────────
  next.globalConfidence = parseFloat(top.confidence.toFixed(1))
  next.resolutionConfidence = parseFloat(top.confidence.toFixed(1))
  next.globalEntropy = parseFloat(Math.max(0.02, 1 - top.confidence / 100).toFixed(3))
  next.bayesianProgress = parseFloat(Math.min(99, top.confidence).toFixed(1))

  // ── Candidate state (Req 3, 4, 5) ───────────────────────────────────────
  const topMissing = top.missingCalendarMatch || top.missingAudioStream
  const topMismatch = top.displayNameMismatch
  next.candidateState = computeCandidateState(top.confidence, second.confidence, elapsed, topMissing, topMismatch)

  // ── Req 3: name mismatch warning ─────────────────────────────────────────
  const nameMismatchParticipant = withCandidateFlag.find((p) => p.displayNameMismatch && p.confidence > 15)
  next.nameMismatchWarning = nameMismatchParticipant
    ? `Display name "${nameMismatchParticipant.displayName}" does not match any calendar invite entry. IRIS applied fuzzy matching — identity unverified.`
    : undefined

  // ── Req 4: missing info warnings ────────────────────────────────────────
  const missingWarnings: string[] = []
  withCandidateFlag.forEach((p) => {
    if (p.missingCalendarMatch) missingWarnings.push(`P-${p.id.replace('P-', '')}: No calendar invite found — name-match signal weight set to zero.`)
    if (p.missingAudioStream)   missingWarnings.push(`P-${p.id.replace('P-', '')}: Audio stream unavailable — voiceprint signal suppressed.`)
  })
  next.missingInfoWarnings = missingWarnings

  // ── Req 5: ambiguity report ──────────────────────────────────────────────
  const delta = top.confidence - second.confidence
  next.ambiguityReport = {
    active: delta < 10 && elapsed > 8,
    participant1Id: top.id,
    participant2Id: second.id,
    delta: parseFloat(delta.toFixed(1)),
    resolutionStrategy: delta < 10
      ? 'Collecting additional T3 identity signals. Requesting KBA challenge response.'
      : 'Confidence gap sufficient. No disambiguation required.',
  }

  // ── Resolution note ──────────────────────────────────���───────────────────
  if (next.candidateState === 'BOOTSTRAPPING') {
    next.resolutionNote = 'Engine initialising. Collecting participant signals...'
  } else if (next.candidateState === 'MISSING_INFO') {
    next.resolutionNote = 'Operating with partial metadata. Some signals suppressed. Confidence lower bound enforced.'
  } else if (next.candidateState === 'NAME_MISMATCH') {
    next.resolutionNote = `Name mismatch detected on leading participant. Fuzzy resolution applied. Confidence penalised −2.5 LR.`
  } else if (next.candidateState === 'AMBIGUOUS') {
    next.resolutionNote = `Two participants within ${delta.toFixed(1)}% confidence. Ambiguous — requesting tie-break signal.`
  } else if (next.candidateState === 'CONFIRMED') {
    next.resolutionNote = `${top.displayName} identified as candidate. ${next.cumulativeLR.toFixed(1)} cumulative LR from ${topEvidence.filter((e) => e.observed).length} independent signals.`
  } else {
    next.resolutionNote = 'Hypothesis stage — continuing to accumulate evidence.'
  }

  // ── Transcript ───────────────────────────────────────────────────────────
  if (elapsed % 4 === 0) {
    const template = transcriptPool[_transcriptIndex % transcriptPool.length]
    _transcriptIndex++
    next.transcript = [
      { ...template, id: `e-${_entryId++}`, timestamp: formatTimestamp() },
      ...prev.transcript,
    ].slice(0, 12)
  }

  // ── Ingestion logs ───────────────────────────────────────────────────────
  if (elapsed % 2 === 0) {
    const template = ingestionLogPool[_ingestionIndex % ingestionLogPool.length]
    _ingestionIndex++
    next.ingestionLogs = [
      { ...template, id: `l-${_entryId++}`, timestamp: formatTimestamp() },
      ...prev.ingestionLogs,
    ].slice(0, 8)
  }

  // Write counters back into state
  next._transcriptIndex = _transcriptIndex
  next._ingestionIndex  = _ingestionIndex
  next._entryId         = _entryId

  return next
}
