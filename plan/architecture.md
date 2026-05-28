# rps-battle — Container Architecture

> **C4 Level**: 2 — Container/Application Architecture

## 1. Application Structure

### 1.1 High-Level Container Diagram

```
┌────────────────────────────────────────────────────────────────┐
│                       BROWSER CLIENT                           │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │              apps/web: Next.js 14 (SPA)                  │ │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────────────┐   │ │
│  │  │  Lobby     │ │ Game Page  │ │ Waiting Room       │   │ │
│  │  │  Page      │ │            │ │                    │   │ │
│  │  │  (SSG)     │ │ (CSR)      │ │ (CSR)              │   │ │
│  │  └────────────┘ └────────────┘ └────────────────────┘   │ │
│  │                                                          │ │
│  │  ┌────────────────────────────────────────────────┐      │ │
│  │  │  SSE Client + REST API                         │      │ │
│  │  │  - Connects to /api/games/{id}/stream (SSE)  │      │ │
│  │  │  - POSTs choices to /api/games/{id}/choice   │      │ │
│  │  └────────────────────────────────────────────────┘      │ │
│  │                                                          │ │
│  │  ┌────────────────────────────────────────────────┐      │ │
│  │  │  Player Identity Manager                       │      │ │
│  │  │  - UUID v4 in localStorage                    │      │ │
│  │  │  - Anonymous display name                     │      │ │
│  │  └────────────────────────────────────────────────┘      │ │
│  └──────────────────────────────────────────────────────────┘ │
│                              │                                  │
│                              │ HTTP REST + WebSocket          │
│                              ▼                                  │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │              apps/api: FastAPI (Vercel Serverless)        │ │
│  │                                                          │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌─────────────────────┐  │ │
│  │  │ /api/games/  │  │ /rooms       │  │ /api/games/         │  │ │
│  │  │ {id}/stream  │  │ GET/POST     │  │ {id}/choice (POST)  │  │ │
│  │  │ (SSE)        │  │              │  │                     │  │ │
│  │  └──────────────┘  └──────────────┘  └─────────────────────┘  │ │
│  │                                                          │ │
│  │  ┌────────────────────────────────────────────────┐    │ │
│  │  │  Game Logic Service                             │    │ │
│  │  │  - determine_winner(choice_a, choice_b)         │    │ │
│  │  │  - check_game_over(scores)                      │    │ │
│  │  │  - Server-authoritative — no client trust       │    │ │
│  │  └────────────────────────────────────────────────┘    │ │
│  └──────────────────────────────────────────────────────────┘ │
│                              │                                  │
│                              │ MongoDB Protocol (Motor)        │
│                              ▼                                  │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │          MongoDB 10.60.184.61:27017                      │ │
│  │  ┌────────────┐  ┌─────────────────────────────────┐    │ │
│  │  │  rooms     │  │  games                          │    │ │
│  │  │  collection│  │  collection                     │    │ │
│  │  └────────────┘  └─────────────────────────────────┘    │ │
│  └──────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

## 2. Frontend Architecture (apps/web — Next.js 14)

### 2.1 Pages/Routes
| Route | Type | Description |
|-------|------|-------------|
| `/` | SSG | Lobby page — list public rooms, create button |
| `/[roomId]` | CSR | Game room — wait for opponent, play RPS |

### 2.2 WebSocket Client

```typescript
// apps/web/lib/ws.ts
export type GameEvent =
  | { type: 'player_joined'; playerId: string; playerName: string }
  | { type: 'player_left'; playerId: string }
  | { type: 'round_start'; round: number }
  | { type: 'player_locked_in'; playerId: string }
  | { type: 'round_result'; winner: number; choices: [string, string]; scores: [number, number] }
  | { type: 'game_over'; winner: number; finalScores: [number, number] }
  | { type: 'rematch_requested'; playerId: string }
  | { type: 'rematch_started' };

export class GameSocket {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private roomId: string;
  private playerId: string;

  constructor(roomId: string, playerId: string) {
    this.roomId = roomId;
    this.playerId = playerId;
  }

  connect(onEvent: (event: GameEvent) => void): void {
    const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL}/ws/rooms/${this.roomId}?player_id=${this.playerId}`;
    this.ws = new WebSocket(wsUrl);

    this.ws.onmessage = (msg) => {
      const event = JSON.parse(msg.data);
      onEvent(event);
    };

    this.ws.onclose = () => {
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        setTimeout(() => {
          this.reconnectAttempts++;
          this.connect(onEvent);
        }, Math.pow(2, this.reconnectAttempts) * 1000);
      }
    };
  }

  sendChoice(choice: 'rock' | 'paper' | 'scissors'): void {
    this.ws?.send(JSON.stringify({ type: 'choice', choice }));
  }

  requestRematch(): void {
    this.ws?.send(JSON.stringify({ type: 'rematch_request' }));
  }

  leave(): void {
    this.ws?.close();
  }
}
```

### 2.3 Component Hierarchy

```
apps/web/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Lobby (SSG)
│   ├── globals.css              # Tailwind + custom styles
│   └── [roomId]/
│       └── page.tsx           # Game room (CSR)
├── components/
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Modal.tsx
│   │   └── Card.tsx
│   └── game/
│       ├── RPCHand.tsx         # Individual RPS hand button
│       ├── GameBoard.tsx       # 3-choice RPS selector
│       ├── WaitingRoom.tsx     # Pre-game waiting screen
│       ├── RoundResult.tsx     # Round outcome display
│       ├── ScoreBoard.tsx      # Scores for both players
│       └── GameOver.tsx        # Match result + rematch
├── lib/
│   ├── ws.ts                  # WebSocket client
│   ├── player.ts              # Anonymous ID (localStorage UUID)
│   └── api.ts                 # REST API helpers
├── types/
│   └── index.ts               # Shared TypeScript types
└── package.json
```

## 3. Backend Architecture (apps/api — FastAPI)

### 3.1 API Endpoints

#### REST Endpoints
```
GET  /rooms              → List public open rooms
POST /rooms              → Create a new room → returns room_id
GET  /rooms/{room_id}    → Get room state
POST /rooms/{room_id}/join → Join a room
DELETE /rooms/{room_id}  → Leave/delete room

GET  /games/{game_id}    → Get game state
POST /games/{game_id}/choice → Submit round choice (alternative to WS)
```

#### SSE Endpoint
```
GET  /api/games/{game_id}/stream  (SSE — server pushes events)
POST /api/games/{game_id}/choice  (client submits choice)
```

### 3.2 WebSocket Message Protocol

**Client → Server:**
```json
{ "type": "join", "player_name": "Minh" }
{ "type": "choice", "choice": "rock" | "paper" | "scissors" }
{ "type": "rematch_request" }
{ "type": "leave" }
```

**Server → Client:**
```json
{ "type": "player_joined", "player_id": "...", "player_name": "..." }
{ "type": "player_left", "player_id": "..." }
{ "type": "round_start", "round": 1 }
{ "type": "player_locked_in", "player_id": "..." }
{ "type": "round_result", "winner": 0|1|null, "choices": ["rock", "paper"], "scores": [2, 1] }
{ "type": "game_over", "winner": 0|1|null, "final_scores": [3, 1] }
{ "type": "rematch_requested", "player_id": "..." }
{ "type": "rematch_started" }
{ "type": "error", "message": "..." }
```

### 3.3 Data Models

#### rooms Collection
```javascript
{
  _id: ObjectId,
  room_id: "ABC123",        // 6-char alphanumeric, indexed
  name: "Phòng của Minh",
  status: "waiting" | "playing" | "finished",
  players: [{
    id: string,             // UUID from client
    name: string,
    joined_at: Date
  }],
  max_players: 2,
  game_id: ObjectId | null,
  created_at: Date,
  updated_at: Date
}
```

#### games Collection
```javascript
{
  _id: ObjectId,
  room_id: ObjectId,        // Reference to room
  players: [string, string],// 2 player UUIDs
  rounds: [{
    round_number: 1,
    choices: [null, null], // Filled when both lock in
    winner: null,           // 0, 1, or null (draw)
    completed_at: Date
  }],
  scores: [0, 0],
  status: "playing" | "finished",
  result: null,             // { winner: 0|1, reason: "score" }
  created_at: Date,
  updated_at: Date
}
```

## 4. Real-time Strategy

### 4.1 Approach: SSE + REST (Vercel-Compatible)
- SSE (Server-Sent Events) for server-to-client push
- REST POST for client-to-server choice submission
- Server-authoritative game state
- Multiple SSE connections per game (one per player)

### 4.2 Connection Lifecycle
1. Player opens game page → SSE connects to `/api/games/{game_id}/stream`
2. Server validates player is in game → starts streaming events
3. When both players are in the room → server pushes `round_start`
4. Both players submit choices via `POST /api/games/{game_id}/choice`
5. Server waits for both (or 15s timeout per round)
6. Server pushes `round_result` to both SSE streams simultaneously
7. After 5 rounds (or when a player reaches 3) → `game_over`
8. Either player can request rematch → `rematch_started`

### 4.3 Reconnection Handling
- If SSE connection drops, client polls `GET /api/games/{game_id}` every 3s as fallback
- If a player disconnects mid-game, the other is notified via `player_left` event
- After 30 seconds, the disconnected player loses by default
- The room is deleted 1 hour after both players leave (TTL index)

## 5. Deployment Architecture

```
┌──────────────────────────────────────┐
│           Cloudflare CDN             │
│  - DDoS protection                   │
│  - SSL termination                   │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│         Vercel (Production)          │
│                                      │
│  ┌────────────────────────────────┐ │
│  │ apps/web — Next.js 14           │ │
│  │ - Static pages (lobby)          │ │
│  │ - Game pages (client-rendered) │ │
│  └────────────────────────────────┘ │
│                                      │
│  ┌────────────────────────────────┐ │
│  │ apps/api — FastAPI             │ │
│  │ - /ws/rooms/* WebSocket        │ │
│  │ - /rooms/* REST                │ │
│  │ - /games/* REST                │ │
│  └────────────────────────────────┘ │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│  MongoDB 10.60.184.61:27017          │
│  - rooms collection (TTL: 1h)        │
│  - games collection                 │
└──────────────────────────────────────┘
```

### 5.1 Vercel Configuration (vercel.json)
```json
{
  "builds": [
    { "src": "apps/web/**", "use": "@vercel/next" },
    { "src": "apps/api/**", "use": "@vercel/python" }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "apps/api/main.py" },
    { "src": "/ws/(.*)", "dest": "apps/api/main.py" },
    { "src": "/(.*)", "dest": "apps/web/$1" }
  ]
}
```
