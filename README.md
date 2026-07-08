# IRIS — Identity Resolution & Inference System

> Real-time candidate identification engine for the **Sherlock** fraud-detection platform.  
> Bayesian belief engine with live evidence board, behavioral inference, and auditable LR signal convergence.

---

## Overview

IRIS (Identity Resolution & Inference System) is a Next.js 16 application that simulates a live, AI-driven candidate identification workflow during video-interview-based fraud investigations. The engine continuously ingests multi-modal signals — audio, video, behavioral, and metadata — and computes a probabilistic Bayesian belief score to identify which meeting participant is the interview candidate.

The system satisfies six core challenge requirements:

| # | Requirement | Implementation |
|---|-------------|---------------|
| 1 | Auto-identify candidate from participant signals | Per-participant LR scoring engine + ranked belief score |
| 2 | Continuously update confidence as signals accumulate | 1-second tick loop via `tickUpdate()` + animated numbers |
| 3 | Handle incorrect display names (name spoofing) | `displayNameMismatch` flag, −2.5 LR penalty, `NAME_MISMATCH` state |
| 4 | Handle missing information (no calendar invite, no audio) | Signal suppression to weight=0 + `MISSING_INFO` state |
| 5 | Handle ambiguous situations (two close-confidence candidates) | `AmbiguityReport` triggers when gap < 10%, requests tie-break signal |
| 6 | Explain why a participant was selected | Full per-signal LR breakdown in Evidence Board rationale panel |

---

## Architecture

### High-Level System Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser (Client)"]
        direction TB
        P[app/page.tsx\nRoot Shell]
        P --> CTX[IRISProvider\nlib/iris-context.tsx]
        CTX --> SB[Sidebar\nNav + Live Metrics]
        CTX --> TB2[TopBar\nCandidate Pill + Recording]
        CTX --> LS[LiveStream\nVideo Feeds + Transcript]
        CTX --> EB[EvidenceBoard\nBayesian Belief Matrix]
        CTX --> DP[DeductionPath\nLR Signal Timeline]
        CTX --> AL[AuditLog\nImmutable Case Records]
    end

    subgraph Engine["Simulation Engine (lib/)"]
        direction TB
        SIM[iris-simulation.ts\nTickUpdate · createInitialState]
        SIM --> CE[computeEvidence\nPer-Participant LR]
        SIM --> CCS[computeCandidateState\nBOOTSTRAPPING → CONFIRMED]
        SIM --> TP[Transcript Pool\n11 scripted entries]
        SIM --> IL[Ingestion Log Pool\n14 log templates]
    end

    CTX -->|setState every 1s| SIM
    SIM -->|IRISState| CTX
```

### Data Flow — Tick Cycle

```mermaid
sequenceDiagram
    participant Timer as setInterval (1s)
    participant Ctx as IRISProvider
    participant Sim as tickUpdate()
    participant Components as React Components

    Timer->>Ctx: elapsed++
    Ctx->>Sim: tickUpdate(prevState, elapsed)
    Sim->>Sim: Evolve speaking ratios
    Sim->>Sim: computeEvidence() per participant
    Sim->>Sim: sumLR() → confidence score
    Sim->>Sim: Rank participants, flag top as candidate
    Sim->>Sim: computeCandidateState()
    Sim->>Sim: Append transcript entry (every 4s)
    Sim->>Sim: Append ingestion log (every 2s)
    Sim-->>Ctx: new IRISState
    Ctx-->>Components: Re-render via useIRIS()
```

### Bayesian LR Signal Tiers

```mermaid
graph LR
    subgraph T1["Tier 1 — Behavioral Baseline"]
        SR[Speaking Ratio\nLR ≈ +0→+4.3]
        QA[Q&A Role Classifier\nLR +1.8 / −1.0]
    end
    subgraph T2["Tier 2 — Temporal Anomaly"]
        VJ[Video Join Pattern\nLR +1.2→+2.1]
        GV[Geo-Velocity / Join Order\nLR +1.4 / −0.3]
    end
    subgraph T3["Tier 3 — Identity Verification"]
        NC[Name / Calendar Match\nLR −2.5 → +7.3]
        VP[Voiceprint Consistency\nLR +2.4 / suppressed]
    end

    T1 -->|Cumulative LR| SCORE[Candidate Confidence\n50 + LR × 4.5]
    T2 -->|Cumulative LR| SCORE
    T3 -->|Cumulative LR| SCORE
    SCORE --> STATE[CandidateState\nBOOTSTRAPPING → CONFIRMED]
```

### Candidate State Machine

```mermaid
stateDiagram-v2
    [*] --> BOOTSTRAPPING : elapsed < 8s

    BOOTSTRAPPING --> MISSING_INFO : missingCalendar\nor missingAudio\n& elapsed < 20s
    BOOTSTRAPPING --> NAME_MISMATCH : displayNameMismatch = true
    BOOTSTRAPPING --> AMBIGUOUS : confidence gap < 8%
    BOOTSTRAPPING --> HYPOTHESIS : topConf > 40%

    MISSING_INFO --> AMBIGUOUS : gap < 8%
    MISSING_INFO --> HYPOTHESIS : topConf > 40%

    NAME_MISMATCH --> HYPOTHESIS : topConf > 40%

    HYPOTHESIS --> AMBIGUOUS : gap narrows < 8%
    HYPOTHESIS --> CONFIRMED : topConf > 75%

    AMBIGUOUS --> CONFIRMED : gap widens > 8%\n& topConf > 75%

    CONFIRMED --> AMBIGUOUS : signal regression
    CONFIRMED --> NAME_MISMATCH : mismatch detected
```

### Component Dependency Graph

```mermaid
graph TD
    Page["app/page.tsx"] --> IRISProvider["IRISProvider\nlib/iris-context.tsx"]
    IRISProvider --> IRISSim["iris-simulation.ts\n(pure functions)"]

    Page --> AppContent["AppContent"]
    AppContent --> Sidebar["Sidebar.tsx"]
    AppContent --> TopBar["TopBar (inline)"]
    AppContent --> LiveStream["LiveStream.tsx"]
    AppContent --> EvidenceBoard["EvidenceBoard.tsx"]
    AppContent --> DeductionPath["DeductionPath.tsx"]
    AppContent --> AuditLog["AuditLog.tsx"]
    AppContent --> MobileBottomNav["MobileBottomNav (inline)"]

    LiveStream --> NeuralGlobe["NeuralGlobe.tsx\n(Three.js / R3F)"]
    LiveStream --> AnimatedNumber["AnimatedNumber.tsx"]
    EvidenceBoard --> AnimatedNumber
    DeductionPath --> AnimatedNumber
    Sidebar --> AnimatedNumber
```

---

## File Structure

```
iris-identity-resolution-system/
├── app/
│   ├── globals.css           # Tailwind v4 @theme tokens, animations, glow utils
│   ├── layout.tsx            # Root layout — Inter + JetBrains Mono fonts, metadata
│   └── page.tsx              # Root shell — IRISProvider, AppContent, TopBar, MobileNav
│
├── components/
│   ├── iris/
│   │   ├── AnimatedNumber.tsx  # RAF-based number counter with ease-out cubic
│   │   ├── AuditLog.tsx        # Paginated table of resolved/ambiguous case records
│   │   ├── DeductionPath.tsx   # Three-tier LR signal convergence timeline
│   │   ├── EvidenceBoard.tsx   # Bayesian belief matrix + identification rationale
│   │   ├── LiveStream.tsx      # Video feeds, transcript, behavioral inference panel
│   │   ├── NeuralGlobe.tsx     # Three.js/R3F wireframe globe (dynamic import, no SSR)
│   │   └── Sidebar.tsx         # Navigation + live confidence/BPM sidebar
│   └── ui/
│       └── button.tsx          # shadcn Button component
│
├── lib/
│   ├── iris-context.tsx        # React context + 1-second tick loop (IRISProvider)
│   ├── iris-simulation.ts      # Full identification engine (pure, no React)
│   └── utils.ts                # cn() Tailwind class merger
│
├── public/                     # Static assets (icons, placeholders)
├── next.config.mjs             # Next.js 16 config
├── package.json
├── tsconfig.json
└── pnpm-lock.yaml
```

---

## Screens

### 1. Live Stream

- 2×2 grid of live camera feeds (subject, interviewer, overview, analytics widget)
- CRT scanline + vignette overlays with `crt-flicker` animation
- Real-time BPM / body-temperature overlay with waveform bars
- Live transcript panel with anomaly classification (CONTRADICTION / EVASION / TECHNICAL_CROSS_REF)
- State banners: BOOTSTRAPPING, AMBIGUOUS, NAME_MISMATCH, MISSING_INFO
- Custom marker input with Enter-to-submit (CJK IME safe)

### 2. Evidence Board

- Confirmed candidate card with 3D hover tilt, holographic shimmer
- Belief distribution bar chart (prior → posterior)
- Real-time ingestion log (INFO / WARN / TRACE / ERROR)
- Ambiguity report (Requirement 5)
- Full per-signal identification rationale with LR bars (Requirement 6)
- Name mismatch + missing info warnings (Requirements 3 & 4)
- Alternative hypotheses grid for rejected participants

### 3. Deduction Path

- Auditable three-tier signal convergence timeline
- Animated glow-trail progress bars per tier
- Cumulative LR counter with SVG ring
- Investigator actions: Verify Manually, Escalate Alert
- Dynamic resolution note derived from candidate state

### 4. Audit Log

- Paginated immutable record table (5 per page)
- Filter by ALL / CONFIRMED / AMBIGUOUS with animated pill transition
- Full-text search across candidate name + interview ID
- Deterministic per-record SHA-style hash chip
- Status badges with glow effects

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI Library | React 19 + shadcn/ui |
| Styling | Tailwind CSS v4 (`@theme` tokens, no config file) |
| Animation | Framer Motion 12 |
| 3D Graphics | Three.js 0.185 + React Three Fiber 9 + Drei 10 |
| Language | TypeScript 5.7 (strict mode) |
| Fonts | Inter (body) + JetBrains Mono (monospace) via `next/font` |
| Package Manager | pnpm |

---

## Getting Started

```bash
# Clone the repository
git clone https://github.com/BugHunterX2101/IRIS.git
cd IRIS

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Design System

IRIS uses a five-token "Obsidian Protocol" colour palette:

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-background` | `#111316` | Page / shell background |
| `--color-surface-container` | `#1e2023` | Card surfaces |
| `--color-primary` | `#adc6ff` | Blue accent, active states |
| `--color-tertiary` | `#ffb95f` | Amber — confidence, warnings |
| `--color-error` | `#ffb4ab` | Red — errors, recording indicators |

Custom CSS animations: `iris-pulse`, `crt-flicker`, `scanline`, `shimmer`, `wave-bar-*`, `holo-shimmer`, `glitch`, `radar-sweep`, `ticker`, `orbit`, `lr-pulse`.

---

## Key Design Decisions

**Pure simulation engine** — `iris-simulation.ts` contains zero React imports and zero side effects. It exports only `createInitialState()` and `tickUpdate()`, making it independently testable.

**Hydration safety** — Timestamps in the initial SSR state are set to `'00:00:00'` placeholders and replaced with real `Date.now()` values only on the client after mount, preventing React hydration mismatches.

**Stable Three.js geometry** — `NeuralGlobe` pre-computes particle geometry inside `useMemo` to prevent per-frame buffer allocations and uses `dynamic()` with `ssr: false` to prevent Three.js from executing server-side.

**State-carried counters** — `_transcriptIndex`, `_ingestionIndex`, and `_entryId` are stored inside `IRISState` rather than in refs, making `tickUpdate` idempotent under React 18 StrictMode double-invocation.

---

## License

MIT
