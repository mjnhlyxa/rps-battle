# rps-battle — Real-time Communication Design

> **C4 Level**: 3 — Real-time Component Design

## 1. Approach: SSE (Server-Sent Events) + REST

WebSockets are not compatible with Vercel's serverless Python functions (stateless, no in-memory state). Instead, we use **SSE** for server-to-client push and **REST POST** for client-to-server messages.

### 1.1 Why SSE
- Vercel serverless natively supports SSE (HTTP chunked response)
- Server can push events to all connected clients without WebSocket infrastructure
- Reliable broadcast via SSE per request instance
- Fallback to polling if SSE connection drops

### 1.2 Architecture
- `GET /api/games/{game_id}/stream` — SSE endpoint, one connection per client
- `POST /api/games/{game_id}/choice` — Submit RPS choice
- `POST /api/rooms/{room_id}/join` — Join room (creates SSE subscription)
- Server maintains a `subscriptions: dict[game_id, list[stream_ids]`] in memory per instance — acceptable since SSE connections are short-lived per request

## 2. Connection Flow

```
Client (Next.js)                          Server (FastAPI)
      |                                          |
      |--- GET /api/games/ABC123/stream (SSE) -->|
      |                                          |--- Validate player in game
      |<-- { type: "game_state", game: {...} } --|
      |                                          |
      |                                          |<-- (opponent submits choice)
      |<-- { type: "player_locked_in", ... } ----|
      |                                          |
      |--- POST /api/games/ABC123/choice ------->|
      |    { "player_id": "uuid", "choice": "rock" }
      |                                          |--- Store choice, wait for both
      |                                          |
      |<-- { type: "round_result", ... } --------|(after both lock in)
      |                                          |
      |  ... repeat for 5 rounds ...             |
      |                                          |
      |<-- { type: "game_over", winner: 0, ... }|
      |                                          |
      |--- POST /api/games/ABC123/rematch ------>|
      |<-- { type: "rematch_started" } ----------|
```

## 3. Server-Side SSE Handler

```python
# apps/api/main.py (excerpt)
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
import asyncio
import json

# In-memory subscription store (per-instance, see note below)
# For production with multiple instances, replace with Redis Pub/Sub
game_subscriptions: dict[str, list[asyncio.Queue]] = {}

async def sse_event_stream(game_id: str, player_id: str):
    queue = asyncio.Queue()
    if game_id not in game_subscriptions:
        game_subscriptions[game_id] = []
    game_subscriptions[game_id].append(queue)

    try:
        # Send initial game state
        game = await game_collection.find_by_id(game_id)
        yield f"data: {json.dumps({'type': 'game_state', 'game': game})}\n\n"

        while True:
            event = await queue.get()
            yield f"data: {json.dumps(event)}\n\n"
    finally:
        game_subscriptions[game_id].remove(queue)

@app.get("/api/games/{game_id}/stream")
async def game_stream(game_id: str, player_id: str):
    return StreamingResponse(
        sse_event_stream(game_id, player_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    )

async def broadcast_to_game(game_id: str, event: dict):
    """Push event to all SSE subscribers of a game."""
    if game_id in game_subscriptions:
        for queue in game_subscriptions[game_id]:
            await queue.put(event)
```

**Note**: The `game_subscriptions` dict is per-instance memory. With Vercel's serverless model (multiple ephemeral instances), this means a player's SSE connection and their `POST /choice` request may hit different instances. To handle this:
1. **Primary approach**: Use **MongoDB change streams** to detect game state changes and push from a single "publisher" instance (the instance that processes the POST). The `POST /choice` handler broadcasts directly to SSE clients connected to *that* instance via `broadcast_to_game`. Players connected to other instances receive updates on their next poll (3s fallback).
2. **Simpler fallback**: Clients poll `GET /api/games/{game_id}` every 3 seconds as a fallback. This is the recommended approach for MVP — SSE provides instant updates when connected to the "right" instance, polling provides eventual consistency otherwise.

## 4. Round Submission Logic

```python
# apps/api/services/game_logic.py
async def handle_choice(game_id: str, player_id: str, choice: str):
    game = await game_collection.find_by_id(game_id)
    player_index = game.players.index(player_id)

    # Submit the choice
    game = await game_collection.submit_choice(game_id, player_index, choice)

    # Push locked_in event to SSE subscribers on this instance
    await broadcast_to_game(game_id, {
        "type": "player_locked_in",
        "player_index": player_index
    })

    # Check if both have locked in
    if all(game.round_locked_in):
        resolved = await game_collection.resolve_round(game_id)
        await broadcast_to_game(game_id, {
            "type": "round_result",
            "round": resolved.current_round - 1,
            "choices": resolved.rounds[-1].choices,
            "winner": resolved.rounds[-1].winner,
            "scores": resolved.scores
        })

        if resolved.status == "finished":
            await broadcast_to_game(game_id, {
                "type": "game_over",
                "winner": resolved.result["winner"],
                "final_scores": resolved.scores,
                "reason": resolved.result["reason"]
            })
        else:
            await broadcast_to_game(game_id, {
                "type": "round_start",
                "round": resolved.current_round,
                "timeout_seconds": 15
            })
```

## 5. Timeout Handling

Each round has a 15-second timeout. If a player doesn't submit in time:

```python
async def start_round_timeout(game_id: str, round_num: int):
    await asyncio.sleep(15)
    game = await game_collection.find_by_id(game_id)
    if game and game.current_round == round_num and game.status == "playing":
        # Not all players locked in — timeout
        winner = None
        if game.round_locked_in[0] and not game.round_locked_in[1]:
            winner = 0
        elif game.round_locked_in[1] and not game.round_locked_in[0]:
            winner = 1
        # Award round to player who submitted, or mark as draw if neither did
        await game_collection.timeout_round(game_id, winner)
        await broadcast_to_game(game_id, {
            "type": "round_result",
            "round": round_num,
            "choices": game.rounds[round_num - 1].choices,
            "winner": winner,
            "scores": game.scores,
            "timeout": True
        })
```

## 6. Reconnection Strategy

1. Client stores `player_id` in localStorage (persistent across refreshes)
2. On reconnect, client calls `GET /api/games/{game_id}` to get full game state
3. Client opens new SSE connection to `/api/games/{game_id}/stream`
4. If opponent disconnected, server broadcasts `opponent_disconnected` with 30s countdown
5. If opponent reconnects within 30s, game continues
6. If timeout expires, the connected player wins by default
7. **SSE polling fallback**: if SSE connection is lost and reconnect fails, client polls `GET /api/games/{game_id}` every 3 seconds
