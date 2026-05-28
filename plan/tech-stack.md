# rps-battle — Technology Stack

## 1. Monorepo

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| Package Manager | Bun | 1.x | Workspace management |
| Monorepo Tool | Turborepo | 2.x | Task scheduling, caching |
| Language | TypeScript | 5.x | Shared between web and type-checked Python |

## 2. Frontend (apps/web)

| Package | Version | Purpose |
|---------|---------|---------|
| next | 14+ | React framework, App Router |
| react | 18+ | UI library |
| typescript | 5.x | Type safety |
| tailwindcss | 3.x | Utility-first CSS |
| @tanstack/react-query | 5+ | Server state (optional, for REST fallback) |
| uuid | 9+ | Player ID generation |
| pydantic | 2+ | Shared validation schemas (web+api) |

## 3. Backend (apps/api)

| Package | Version | Purpose |
|---------|---------|---------|
| fastapi | 0.100+ | Web framework |
| uvicorn | 0.23+ | ASGI server |
| motor | 3.3+ | Async MongoDB driver |
| pydantic | 2+ | Data validation |
| python | 3.11+ | Runtime |

## 4. Development Tools

| Package | Version | Purpose |
|---------|---------|---------|
| eslint | 8+ | Linting (web) |
| prettier | 3+ | Formatting |
| bun | 1.x | Package management |
| @types/node | 20+ | Node type definitions |

## 5. Infrastructure

| Service | Purpose | Plan |
|---------|---------|------|
| Vercel | Hosting (Next.js + FastAPI) | Free/Hobby |
| MongoDB | Database | 10.60.184.61:27017 |
| GitHub | Source control, CI | Free |

## 6. File Structure

```
rps-battle/
├── apps/
│   ├── web/                  # Next.js 14
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx      # Lobby (SSG)
│   │   │   ├── [roomId]/
│   │   │   │   └── page.tsx  # Game (CSR)
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── ui/           # Button, Modal, Card
│   │   │   └── game/         # RPCHand, GameBoard, etc.
│   │   ├── lib/
│   │   │   ├── ws.ts          # WebSocket client
│   │   │   ├── player.ts     # Anonymous ID
│   │   │   └── api.ts        # REST helpers
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── api/                  # FastAPI
│       ├── main.py           # App entry, WebSocket handler
│       ├── routers/
│       │   ├── rooms.py
│       │   └── games.py
│       ├── models/
│       │   ├── room.py
│       │   └── game.py
│       ├── services/
│       │   └── game_logic.py
│       ├── requirements.txt
│       └── vercel.json
├── package.json              # Bun workspace root
├── turbo.json               # Turborepo config
├── bun.lockb
└── .env.example
```
