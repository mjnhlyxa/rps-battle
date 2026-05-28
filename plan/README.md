# rps-battle — Technical Plan

> **Status**: Draft | Created: 2026-05-29 | Last Updated: 2026-05-29
> **C4 Level**: 1 — Context Overview

## 1. Game Overview

### 1.1 Game Concept
rps-battle is a real-time online Rock-Paper-Scissors game where two players compete in best-of-5 rounds. Players join rooms via shareable codes, lock in their choices simultaneously, and the server reveals both choices at once to ensure fairness. The game is zero-friction: no signup, instant play, and fully responsive.

### 1.2 Game Type
- **Genre**: Arcade / Real-time Multiplayer
- **Platform**: Web browser (desktop primary, mobile responsive)
- **Session Length**: Quick 1-3 minute matches (best of 5 rounds)
- **Multiplayer Model**: Real-time 1v1 with room codes, public lobby
- **Account Required**: No — anonymous play supported via localStorage UUID

### 1.3 Target Audience
- Casual gamers looking for quick competitive fun
- Friends wanting a quick distraction via shared room link
- Mobile users between meetings or commutes
- Anyone wanting near-instant matchmaking without account creation

## 2. System Context (C4 L1)

### 2.1 User Interactions

```
┌─────────────────────────────────────────────────────────────┐
│                        USERS                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ Desktop     │  │ Mobile      │  │ Future: Admin      │  │
│  │ Browser     │  │ Browser     │  │ Dashboard          │  │
│  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘  │
└─────────┼───────────────┼────────────────────┼─────────────┘
          │               │                    │
          ▼               ▼                    ▼
┌─────────────────────────────────────────────────────────────┐
│                   rps-battle                                │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ apps/web: Next.js 14 (Browser)                      │   │
│  │ - Lobby page (SSG) - list open rooms                │   │
│  │ - Game page (CSR) - play RPS with real-time sync    │   │
│  │ - API routes for REST                                │   │
│  └──────────────────────────┬──────────────────────────┘   │
│                             │                                │
│  ┌──────────────────────────▼──────────────────────────┐   │
│  │ apps/api: FastAPI (WebSocket + REST)                │   │
│  │ - /ws/rooms/{room_id} — WebSocket for game events  │   │
│  │ - /rooms — CRUD for rooms                          │   │
│  │ - /games — CRUD for games                          │   │
│  └──────────────────────────┬──────────────────────────┘   │
│                             │                                │
│  ┌──────────────────────────▼──────────────────────────┐   │
│  │ MongoDB 10.60.184.61:27017                         │   │
│  │ - rooms collection (lobby, players, status)        │   │
│  │ - games collection (rounds, scores, moves)          │   │
│  │ - TTL index to auto-delete stale rooms (1h)         │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 External System Integrations
| External System | Purpose | Integration Method |
|-----------------|---------|-------------------|
| MongoDB Atlas 10.60.184.61 | Persistent game/room data | Motor (async MongoDB driver) |
| Vercel | Hosting Next.js frontend | Auto-deploy on git push |
| Vercel Functions | Hosting FastAPI backend | `vercel.json` routing |
| GitHub | Source code & CI/CD | Push to mjnhlyxa repo |

### 2.3 Data Flow Overview
1. User opens URL → Vercel serves Next.js static/SSR app
2. App loads in browser → generates anonymous playerId (UUID v4 in localStorage)
3. User creates/joins room → WebSocket connects to FastAPI
4. Both players lock in choices → server waits for both, then reveals simultaneously
5. Round result broadcast to both players via WebSocket
6. After 5 rounds, match result saved to MongoDB, shown to both players
7. Players can rematch or return to lobby

### 2.4 Key Non-Functional Requirements
- **Performance**: First contentful paint < 2s, time to interactive < 3s
- **Scalability**: Support 100 concurrent games (50 pairs of players)
- **Availability**: 99.5% uptime (Vercel SLA)
- **Data Persistence**: All game data persists across sessions in MongoDB
- **Mobile Support**: Full gameplay at 375px viewport
- **Latency**: Round result displayed within 500ms of both players submitting

## 3. Technology Stack Summary

| Layer | Technology | Version | Notes |
|-------|-----------|--------|-------|
| Frontend Framework | Next.js | 14+ | App Router, TypeScript |
| Language | TypeScript | 5.x | Strict mode |
| Styling | Tailwind CSS | 3.x | Mobile-first responsive |
| Backend Framework | FastAPI | 0.100+ | Python async |
| Language | Python | 3.11+ | Type annotations |
| Database Driver | Motor | 3.3+ | Async MongoDB driver |
| WebSocket | FastAPI WebSockets | — | Native support |
| Hosting | Vercel | — | Frontend + Backend |
| Package Manager | Bun | 1.x | Monorepo management |
| Database Host | MongoDB | 6.x | 10.60.184.61:27017 |

## 4. Monorepo Structure

```
rps-battle/
├── apps/
│   ├── web/               # Next.js 14 frontend
│   │   ├── app/
│   │   │   ├── page.tsx           # Lobby (SSG)
│   │   │   ├── [roomId]/
│   │   │   │   └── page.tsx       # Game page (CSR)
│   │   │   └── api/               # Next.js API routes (optional)
│   │   ├── components/
│   │   │   ├── ui/               # Generic UI
│   │   │   └── game/             # RPS-specific components
│   │   ├── lib/
│   │   │   ├── ws.ts             # WebSocket client
│   │   │   └── player.ts         # Anonymous ID
│   │   └── package.json
│   └── api/                # FastAPI backend
│       ├── main.py
│       ├── routers/
│       │   ├── rooms.py
│       │   └── games.py
│       ├── models/
│       │   ├── room.py
│       │   └── game.py
│       ├── services/
│       │   └── game_logic.py
│       └── requirements.txt
├── package.json           # Bun workspace root
├── bun.lockb
├── vercel.json            # Vercel routing config
└── .env.example
```

## 5. Security Considerations
- Anonymous player IDs (UUID v4) — no PII stored
- No authentication required for core gameplay
- Input validation on all WebSocket messages and API endpoints
- Room codes are 6-char alphanumeric — hard to guess but shareable
- Server-authoritative game logic prevents client cheating

## 6. Cost Projection (Free Tier)

| Service | Free Tier Limit | Projected Usage | Buffer |
|---------|-----------------|-----------------|--------|
| Vercel | 100GB bandwidth/mo | ~5GB (100 users × 50MB) | OK |
| MongoDB Atlas | 512MB storage | ~50MB (1000 games) | OK |
| GitHub | Unlimited | Small codebase | OK |

## 7. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|-----------|
| MongoDB connection failure | Low | High | Connection pooling, retry logic |
| WebSocket disconnections | Medium | Medium | Auto-reconnect with exponential backoff |
| Opponent drops mid-game | Medium | Low | 30s timeout, opponent wins by default |
| Concurrent game limit | Low | Medium | Implement room capacity limits |
| Cold start latency on Vercel | Medium | Low | Keep functions warm, optimize bundle |
