<div align="center">

# IRIS
### Identity Resolution & Inference System

**Real-time, Bayesian candidate identification for video-interview fraud investigations.**

[![Live Demo](https://img.shields.io/badge/LIVE%20DEMO-iris--identity--resolution.vercel.app-adc6ff?style=for-the-badge&logo=vercel&logoColor=black&labelColor=111316)](https://iris-identity-resolution.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16-white?style=for-the-badge&logo=next.js&logoColor=white&labelColor=111316)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=111316)](https://typescriptlang.org)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-12-ff6bff?style=for-the-badge&logo=framer&logoColor=white&labelColor=111316)](https://www.framer.com/motion/)
[![Three.js](https://img.shields.io/badge/Three.js-0.185-white?style=for-the-badge&logo=three.js&logoColor=white&labelColor=111316)](https://threejs.org)

---

> IRIS continuously ingests **multi-modal participant signals** during a live video interview,  
> computes a probabilistic **Bayesian belief score** across three evidence tiers,  
> and identifies the true candidate — surfacing every reason why.

---

![IRIS Live Stream](https://hebbkx1anhila5yf.public.blob.vercel-storage.com/screen-dIVOlF5l0em7T4emMEG0KddwSD7d5a.png)

</div>

---

## What is IRIS?

IRIS (Identity Resolution & Inference System) is a **Next.js 16 operational dashboard** built for the Sherlock fraud-detection platform. It solves a hard real-world problem: during a video-interview hiring workflow, which participant is actually the verified candidate — and how confident can the system be?

Rather than relying on a single rule (e.g. "who joined first"), IRIS accumulates **six independent weak signals** across three Bayesian tiers, computes a likelihood-ratio score per participant every second, and surfaces a live, auditable explanation of its reasoning. It gracefully handles name mismatches, missing metadata, and ambiguous multi-candidate situations without making silent incorrect assumptions.

---

## Live Demo

**[https://iris-identity-resolution.vercel.app/](https://iris-identity-resolution.vercel.app/)**

The demo runs a deterministic real-time simulation of a live fraud-investigation interview. Every component — transcript, confidence scores, Bayesian tiers, ingestion logs — updates every second from the same shared engine state. No backend required.

---

## Core Requirements

| # | Challenge Requirement | How IRIS satisfies it |
|---|---|---|
| 1 | Auto-identify the candidate | Per-participant LR scoring engine ranks all participants every tick; highest score is flagged candidate |
| 2 | Continuously update confidence | `tickUpdate()` runs every 1 second; speaking ratios grow, signals gate by elapsed time |
| 3 | Handle incorrect display names | `displayNameMismatch` flag applies −2.5 LR penalty and triggers `NAME_MISMATCH` state |
| 4 | Handle missing information | Missing calendar / audio stream suppresses the affected signal to LR=0 with an amber warning |
| 5 | Handle ambiguous situations | `AmbiguityReport` activates when the top-two gap < 8%; tie-break strategy shown to analyst |
| 6 | Explain the selection | Per-signal LR breakdown with data source + plain-English rationale in Evidence Board |

---

## Bonus Point Criteria

| Criterion | Satisfied | Where |
|---|---|---|
| Multiple weak signals | **Yes** | 6 signals across 3 tiers in `computeEvidence()` |
| Confidence score | **Yes** | `globalConfidence`, `cumulativeLR`, `resolutionConfidence`, per-tier LR values |
| Explains selection | **Yes** | Evidence Board "Identification Rationale" panel + Deduction Path tier notes |
| Continues learning | **Yes** | Speaking ratio grows per tick; signals gate on `elapsed` — confidence rises as evidence accumulates |
| Works in real time | **Yes** | 1-second `setInterval` in `IRISProvider`; all UI values animate on every tick |
| Handles uncertainty | **Yes** | 4 named uncertainty states: `BOOTSTRAPPING`, `MISSING_INFO`, `NAME_MISMATCH`, `AMBIGUOUS` |

---

## Architecture

### High-Level System Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser — Client"]
        direction TB
        P["app/page.tsx\nRoot Shell + TopBar"]
        P --> CTX["IRISProvider\nlib/iris-context.tsx\nsetInterval 1s tick"]
        CTX --> SB["Sidebar\nNav · Live Confidence · BPM"]
        CTX --> LS["LiveStream\nVideo Feeds · Transcript · Inference"]
        CTX --> EB["EvidenceBoard\nBayesian Belief Matrix · Rationale"]
        CTX --> DP["DeductionPath\nLR Signal Timeline · Tier Breakdown"]
        CTX --> AL["AuditLog\nImmutable Paginated Case Records"]
    end

    subgraph Engine["Simulation Engine — lib/iris-simulation.ts"]
        direction LR
        CE["computeEvidence()\n6 signals per participant"]
        SL["sumLR()\nCumulative Bayesian score"]
        CCS["computeCandidateState()\nBOOTSTRAPPING → CONFIRMED"]
        IR["buildRationale()\nPer-signal explanation strings"]
        CE --> SL --> CCS --> IR
    end

    CTX -->|"tickUpdate(prevState, elapsed)"| Engine
    Engine -->|"new IRISState"| CTX
```

### Data Flow — The 1-Second Tick Cycle

```mermaid
sequenceDiagram
    participant Timer as setInterval (1 000 ms)
    participant Ctx as IRISProvider
    participant Sim as tickUpdate()
    participant UI as React Components

    Timer->>Ctx: elapsed++
    Ctx->>Sim: tickUpdate(prevState, elapsed)

    Note over Sim: Evolve participant signals
    Sim->>Sim: speakingRatio += 0.004 (candidate)
    Sim->>Sim: bpm drift · bodyTemp drift

    Note over Sim: Compute evidence per participant
    Sim->>Sim: computeEvidence() → SignalEvidence[]
    Sim->>Sim: sumLR() → confidence score

    Note over Sim: Rank & resolve
    Sim->>Sim: Sort participants by confidence
    Sim->>Sim: Flag top participant as isCandidate
    Sim->>Sim: computeCandidateState() → CONFIRMED / AMBIGUOUS / …

    Note over Sim: Update streams
    Sim->>Sim: Append transcript entry (every 4s)
    Sim->>Sim: Append ingestion log (every 2s)
    Sim->>Sim: Write counters back into state

    Sim-->>Ctx: new IRISState (immutable)
    Ctx-->>UI: Re-render via useIRIS() context
```

### Bayesian LR Signal Tiers

```mermaid
graph LR
    subgraph T1["Tier 1 — Behavioral Baseline (gates at t > 10s)"]
        SR["Speaking Ratio\nLR 0 → +4.3\nSource: audio stream"]
        QA["Q&A Role Classifier\nLR +1.8 (answering) / −1.0 (asking)\nSource: NLP transcript"]
    end

    subgraph T2["Tier 2 — Temporal Anomaly (gates at t > 15s)"]
        VJ["Video Join Pattern\nLR +1.2 → +2.1\nSource: webcam events"]
        GV["Geo-Velocity / Join Order\nLR +1.4 (first) / −0.3 (late)\nSource: join/leave events"]
    end

    subgraph T3["Tier 3 — Identity Verification (gates at t > 20s)"]
        NC["Name / Calendar Match\nLR +7.3 (match) / −2.5 (mismatch)\nSource: calendar invite"]
        VP["Voiceprint Consistency\nLR +2.4 (consistent) / 0 (missing stream)\nSource: audio fingerprint"]
    end

    T1 & T2 & T3 -->|sumLR| SCORE["Candidate Confidence\n= 50 + cumulativeLR × 4.5"]
    SCORE --> STATE["CandidateState"]
```

### Candidate State Machine

```mermaid
stateDiagram-v2
    direction LR
    [*] --> BOOTSTRAPPING : elapsed < 8s\nNo signals yet

    BOOTSTRAPPING --> MISSING_INFO   : missing calendar\nor audio stream
    BOOTSTRAPPING --> NAME_MISMATCH  : displayNameMismatch\n= true
    BOOTSTRAPPING --> HYPOTHESIS     : topConf > 40%
    BOOTSTRAPPING --> AMBIGUOUS      : confidence gap\n< 8%

    MISSING_INFO --> HYPOTHESIS      : topConf > 40%
    MISSING_INFO --> AMBIGUOUS       : gap < 8%

    NAME_MISMATCH --> HYPOTHESIS     : topConf > 40%

    HYPOTHESIS --> CONFIRMED         : topConf > 75%
    HYPOTHESIS --> AMBIGUOUS         : gap narrows < 8%

    AMBIGUOUS --> CONFIRMED          : gap > 8%\n& topConf > 75%
    AMBIGUOUS --> HYPOTHESIS         : gap widens

    CONFIRMED --> AMBIGUOUS          : signal regression
    CONFIRMED --> NAME_MISMATCH      : mismatch detected late
```

### Component Dependency Graph

```mermaid
graph TD
    PG["app/page.tsx"]
    PG --> IP["IRISProvider\nlib/iris-context.tsx"]
    IP --> IS["iris-simulation.ts\npure · no React · no side-effects"]
    PG --> AC["AppContent"]
    AC --> SB["Sidebar.tsx"]
    AC --> LS["LiveStream.tsx"]
    AC --> EB["EvidenceBoard.tsx"]
    AC --> DP["DeductionPath.tsx"]
    AC --> AL["AuditLog.tsx"]
    LS --> NG["NeuralGlobe.tsx\nThree.js · R3F · dynamic/ssr:false"]
    LS --> AN["AnimatedNumber.tsx\nRAF cubic ease-out"]
    EB --> AN
    DP --> AN
    SB --> AN
    SB --> IP
    LS --> IP
    EB --> IP
    DP --> IP
    AL -.->|static data| IS
```

---

## Screens

<table>
<tr>
<td width="50%">

### Live Stream
Real-time video feeds with CRT scanline overlays, live BPM / body-temperature telemetry, and a scrolling transcript panel that classifies anomalies (`CONTRADICTION`, `EVASION`, `TECHNICAL_CROSS_REF`) as they occur. A full-width state banner surfaces `BOOTSTRAPPING`, `AMBIGUOUS`, `NAME_MISMATCH`, and `MISSING_INFO` conditions in real time.

</td>
<td width="50%">

### Evidence Board
The Bayesian belief matrix showing the confirmed candidate card (with 3D hover tilt and holographic shimmer), a prior→posterior belief distribution chart, a live ingestion log stream, the full **identification rationale** panel (Req 6), and alternative hypothesis cards for rejected participants.

</td>
</tr>
<tr>
<td width="50%">

### Deduction Path
An auditable three-tier signal convergence timeline displaying each signal's LR contribution, animated glow-trail progress bars, and a cumulative LR ring counter. Investigator actions (Verify Manually, Escalate Alert) and a dynamic resolution note are driven by the live engine state.

</td>
<td width="50%">

### Audit Log
A paginated, immutable case-record table with full-text search, ALL / CONFIRMED / AMBIGUOUS filter tabs, per-row confidence mini-bars, a deterministic SHA-style hash chip per record, and animated row entrance effects on page transitions.

</td>
</tr>
</table>

---

## File Structure

```
IRIS/
├── app/
│   ├── globals.css             # Tailwind v4 @theme tokens · 15 custom keyframe animations
│   ├── layout.tsx              # Root layout — Inter + JetBrains Mono · metadata · viewport
│   └── page.tsx                # Root shell — IRISProvider · AppContent · TopBar · MobileNav
│
├── components/
│   └── iris/
│       ├── AnimatedNumber.tsx  # RAF-based numeric counter · cubic ease-out · SSR-safe
│       ├── AuditLog.tsx        # Paginated + filterable + searchable case records table
│       ├── DeductionPath.tsx   # Three-tier LR signal convergence timeline + LR ring
│       ├── EvidenceBoard.tsx   # Bayesian belief matrix · rationale · ambiguity · warnings
│       ├── LiveStream.tsx      # Video feeds · CRT FX · transcript · inference panel
│       ├── NeuralGlobe.tsx     # Three.js/R3F wireframe globe · dynamic import · ssr:false
│       └── Sidebar.tsx         # Navigation · live confidence · live BPM · particle field
│
├── lib/
│   ├── iris-context.tsx        # React context + 1-second setInterval tick (IRISProvider)
│   ├── iris-simulation.ts      # Full identification engine — pure functions · no React
│   └── utils.ts                # cn() Tailwind class merger (shadcn convention)
│
├── public/                     # Static assets
├── next.config.mjs             # Next.js 16 — images.unoptimized
├── package.json                # iris-identity-resolution-system
├── tsconfig.json               # strict mode · path alias @/*
└── pnpm-lock.yaml
```

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router, Turbopack) | 16 |
| UI Library | React + shadcn/ui | 19 |
| Styling | Tailwind CSS v4 (`@theme` tokens, zero config file) | 4 |
| Animation | Framer Motion | 12 |
| 3D Graphics | Three.js + React Three Fiber + Drei | 0.185 / 9 / 10 |
| Language | TypeScript (strict mode) | 5.7 |
| Fonts | Inter (body) · JetBrains Mono (code) | via `next/font/google` |
| Package Manager | pnpm | 9 |
| Deployment | Vercel | — |

---

## Design System — "Obsidian Protocol"

A five-token dark palette chosen for maximum readability under ambient screen glow conditions.

| Token | Hex | Role |
|---|---|---|
| `--color-background` | `#111316` | Page / shell background |
| `--color-surface-container` | `#1e2023` | Card + panel surfaces |
| `--color-primary` | `#adc6ff` | Blue accent — active states, links, T1 signals |
| `--color-tertiary` | `#ffb95f` | Amber — confidence scores, warnings, T2 signals |
| `--color-error` | `#ffb4ab` | Red-pink — errors, REC indicator, name mismatch |

**Custom animations** — `iris-pulse`, `crt-flicker`, `scanline`, `shimmer`, `wave-bar-1..5`, `holo-shimmer`, `glitch`, `radar-sweep`, `ticker`, `orbit`, `lr-pulse` (15 total).

---

## Getting Started

```bash
# 1. Clone
git clone https://github.com/BugHunterX2101/IRIS.git
cd IRIS

# 2. Install
pnpm install

# 3. Run
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) — or visit the live deployment directly:

**[https://iris-identity-resolution.vercel.app/](https://iris-identity-resolution.vercel.app/)**

---

## Key Engineering Decisions

**Pure simulation engine** — `iris-simulation.ts` has zero React imports and zero side effects. Only `createInitialState()` and `tickUpdate(prevState, elapsed)` are exported, making the entire identification engine independently testable with `jest` or `vitest` without spinning up a browser.

**Hydration-safe timestamps** — Initial SSR state uses static `'00:00:00'` timestamp placeholders. Live timestamps (`Date.now()`) are injected only on the client inside `tickUpdate()`, and transcript card timestamps are rendered via a `ClientTimestamp` component that mounts only after hydration — eliminating React hydration mismatches.

**StrictMode-safe counters** — `_transcriptIndex`, `_ingestionIndex`, and `_entryId` are stored inside `IRISState` rather than as module-level globals. This makes `tickUpdate` idempotent under React 18/19 StrictMode's intentional double-invocation — the counters cannot be double-incremented.

**Zero-cost Three.js** — `NeuralGlobe` pre-computes all particle geometry inside `useMemo` to avoid per-frame `BufferAttribute` allocations, and is loaded via `next/dynamic` with `ssr: false` so Three.js never executes server-side.

---

## Repository

**GitHub:** [https://github.com/BugHunterX2101/IRIS](https://github.com/BugHunterX2101/IRIS)  
**Live:** [https://iris-identity-resolution.vercel.app/](https://iris-identity-resolution.vercel.app/)

---

<div align="center">
MIT License · Built for the Sherlock Challenge
</div>
