# rps-battle — API Design

> **C4 Level**: 3 — Component Specification (API)

## 1. API Overview

**Base URL (Vercel)**: `https://rps-battle.vercel.app`

**SSE URL**: `https://rps-battle.vercel.app/api/games/{game_id}/stream`

**REST API Base**: `https://rps-battle.vercel.app`

All endpoints return JSON. No authentication required (anonymous play).

## 2. REST Endpoints

### 2.1 Room Endpoints

#### POST /api/rooms — Create Room
**Request:**
```json
{
  "name": "Game with friends",
  "player_id": "550e8400-e29b-41d4-a716-446655440000",
  "player_name": "Minh"
}
```
**Response (201):**
```json
{
  "id": "665f1a2b3c4d5e6f7a8b9c0d1",
  "room_id": "ABC123",
  "name": "Game with friends",
  "status": "waiting",
  "players": [
    { "id": "550e8400-e29b-41d4-a716-446655440000", "name": "Minh", "joined_at": "2026-05-29T10:00:00Z" }
  ],
  "max_players": 2,
  "share_url": "https://rps-battle.vercel.app/ABC123"
}
```

#### GET /api/rooms — List Open Rooms
**Response (200):**
```json
{
  "rooms": [
    {
      "id": "665f1a2b3c4d5e6f7a8b9c0d1",
      "room_id": "XYZ789",
      "name": "Anyone want to play?",
      "status": "waiting",
      "players": [{ "id": "abc", "name": "Player1", "joined_at": "..." }],
      "max_players": 2,
      "player_count": 1
    }
  ]
}
```

#### GET /api/rooms/{room_id} — Get Room Details
**Response (200):**
```json
{
  "id": "665f1a2b3c4d5e6f7a8b9c0d1",
  "room_id": "XYZ789",
  "name": "Anyone want to play?",
  "status": "waiting",
  "players": [...],
  "max_players": 2,
  "game_id": null
}
```

#### POST /api/rooms/{room_id}/join — Join Room
**Request:**
```json
{
  "player_id": "550e8400-e29b-41d4-a716-446655440001",
  "player_name": "Lan"
}
```
**Response (200):**
```json
{
  "success": true,
  "room": { ... },
  "player_index": 1
}
```
**Error (409 — Room Full):**
```json
{
  "success": false,
  "error": "ROOM_FULL",
  "message": "This room already has 2 players"
}
```

#### DELETE /api/rooms/{room_id}/leave — Leave Room
**Request:**
```json
{
  "player_id": "550e8400-e29b-41d4-a716-446655440001"
}
```
**Response (200):**
```json
{
  "success": true
}
```

### 2.2 Game Endpoints

#### GET /api/games/{game_id} — Get Game State
**Response (200):**
```json
{
  "id": "665f1a2b3c4d5e6f7a8b9c0d2",
  "room_id": "XYZ789",
  "players": ["player-uuid-1", "player-uuid-2"],
  "current_round": 3,
  "scores": [2, 1],
  "status": "playing",
  "rounds": [
    { "round_number": 1, "choices": ["rock", "scissors"], "winner": 0, "completed_at": "..." },
    { "round_number": 2, "choices": ["paper", "rock"], "winner": 0, "completed_at": "..." },
    { "round_number": 3, "choices": ["scissors", null], "winner": null, "completed_at": null }
  ],
  "round_locked_in": [true, false],
  "result": null
}
```

## 3. SSE (Server-Sent Events) Protocol

### 3.1 SSE Stream Endpoint
```
GET /api/games/{game_id}/stream
```
- Response: `text/event-stream`
- Each player opens their own SSE connection to their active game
- Server pushes events as they occur
- Client reconnects automatically on disconnect (with polling fallback)

### 3.2 Server → Client Events (SSE)

```typescript
// Game state sync (on connect and after reconnect)
{ "type": "game_state", "game": { ...full game state... } }

// A player locked in their choice
{ "type": "player_locked_in", "player_index": 0 | 1 }

// Round completed — both revealed simultaneously
{ "type": "round_result", "round": 1, "choices": ["rock", "scissors"], "winner": 0|null, "scores": [1, 0] }

// Match completed
{ "type": "game_over", "winner": 0|1|null, "final_scores": [3, 1], "reason": "score" }

// Opponent disconnected
{ "type": "opponent_disconnected", "timeout_seconds": 30 }

// Opponent reconnected
{ "type": "opponent_reconnected" }

// Opponent timeout — player wins by default
{ "type": "opponent_timeout", "winner": 0 }

// Rematch requested by a player
{ "type": "rematch_requested", "player_index": 0 | 1 }

// Rematch started — new game created
{ "type": "rematch_started", "new_game_id": "..." }

// Error occurred
{ "type": "error", "code": "ERROR_CODE", "message": "Human readable" }
```

### 3.3 Client → Server (REST)

```typescript
// Submit RPS choice
POST /api/games/{game_id}/choice
{ "player_id": "uuid", "choice": "rock" | "paper" | "scissors" }

// Request rematch
POST /api/games/{game_id}/rematch
{ "player_id": "uuid" }
```

### 3.4 REST Choice Submission

#### POST /api/games/{game_id}/choice
**Request:**
```json
{
  "player_id": "550e8400-e29b-41d4-a716-446655440000",
  "choice": "rock"
}
```
**Response (200):**
```json
{
  "success": true,
  "locked_in": true,
  "waiting_for_opponent": false
}
```
**Response (200 — waiting):**
```json
{
  "success": true,
  "locked_in": true,
  "waiting_for_opponent": true
}
```

## 4. Error Handling

### 4.1 Error Response Format
```json
{
  "success": false,
  "error": "ERROR_CODE",
  "message": "Human-readable message"
}
```

### 4.2 Error Codes
| HTTP/WS Code | Error Code | Meaning |
|--------------|-----------|---------|
| 400 | INVALID_REQUEST | Malformed request body |
| 400 | INVALID_CHOICE | Choice must be rock, paper, or scissors |
| 404 | ROOM_NOT_FOUND | Room ID does not exist |
| 404 | GAME_NOT_FOUND | Game ID does not exist |
| 409 | ROOM_FULL | Cannot join — room at max players |
| 409 | GAME_ALREADY_STARTED | Game already in progress |
| 409 | ALREADY_SUBMITTED | Player already locked in for this round |
| 403 | NOT_IN_ROOM | Player not in this room |
| 403 | NOT_YOUR_TURN | Game logic error |
| 408 | ROUND_TIMEOUT | 15s round timer expired |
| 500 | SERVER_ERROR | Internal server error |

## 5. Rate Limiting

- WebSocket connections: 1 per player per room
- REST API: 60 requests/minute per IP (Vercel default)
- Room creation: 10 rooms/minute per IP
- Choice submission: 1 per round (enforced server-side)
