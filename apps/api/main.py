import asyncio
import json
import os
import random
import string
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse

# ─── In-Memory Store (for local testing) ────────────────────────────────────

class InMemoryDB:
    def __init__(self):
        self.rooms: dict = {}
        self.games: dict = {}
        self.next_id = 1

db = InMemoryDB()

async def get_db():
    return db

# ─── SSE Subscriptions ───────────────────────────────────────────────────────

game_subscriptions: dict[str, list[asyncio.Queue]] = {}

async def broadcast_to_game(game_id: str, event: dict):
    if game_id in game_subscriptions:
        for queue in game_subscriptions[game_id]:
            await queue.put(event)

# ─── Game Logic ───────────────────────────────────────────────────────────────

def determine_winner(a: str, b: str) -> Optional[int]:
    if a == b:
        return None
    wins = {"rock": "scissors", "paper": "rock", "scissors": "paper"}
    return 0 if wins[a] == b else 1

def generate_room_id():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

# ─── Models ───────────────────────────────────────────────────────────────────

class Player(BaseModel):
    id: str
    name: str = "Anonymous"
    joined_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Room(BaseModel):
    id: Optional[str] = None
    room_id: str
    name: str = "RPS Room"
    status: str = "waiting"
    players: list[Player] = []
    max_players: int = 2
    game_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Round(BaseModel):
    round_number: int
    choices: list[Optional[str]] = [None, None]
    winner: Optional[int] = None
    completed_at: Optional[datetime] = None

class Game(BaseModel):
    id: Optional[str] = None
    room_id: str
    players: list[str] = []
    rounds: list[Round] = []
    scores: list[int] = [0, 0]
    status: str = "waiting"
    result: Optional[dict] = None
    current_round: int = 1
    round_locked_in: list[bool] = [False, False]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ─── Request Models ────────────────────────────────────────────────────────────

class CreateRoomRequest(BaseModel):
    player_id: str
    player_name: str = "Anonymous"

class JoinRoomRequest(BaseModel):
    player_id: str
    player_name: str = "Anonymous"

class ChoiceRequest(BaseModel):
    player_id: str
    choice: str = Field(..., pattern="^(rock|paper|scissors)$")

class RematchRequest(BaseModel):
    player_id: str

# ─── Lifespan ─────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield

# ─── App ─────────────────────────────────────────────────────────────────────

app = FastAPI(title="rps-battle API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── SSE Stream ───────────────────────────────────────────────────────────────

@app.get("/api/games/{game_id}/stream")
async def game_stream(game_id: str, player_id: str = Query(...)):
    queue = asyncio.Queue()

    if game_id not in game_subscriptions:
        game_subscriptions[game_id] = []
    game_subscriptions[game_id].append(queue)

    async def event_generator():
        try:
            database = await get_db()
            game = database.games.get(game_id)
            if game:
                yield {"event": "game_state", "data": json.dumps({"type": "game_state", "game": game})}
            else:
                yield {"event": "error", "data": json.dumps({"type": "error", "code": "GAME_NOT_FOUND", "message": "Game not found"})}

            while True:
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=30)
                    yield {"event": "message", "data": json.dumps(event)}
                except asyncio.TimeoutError:
                    yield {"event": "heartbeat", "data": json.dumps({"type": "heartbeat"})}
        finally:
            if game_id in game_subscriptions and queue in game_subscriptions[game_id]:
                game_subscriptions[game_id].remove(queue)

    return EventSourceResponse(event_generator())

# ─── REST API ─────────────────────────────────────────────────────────────────

@app.post("/api/rooms")
async def create_room(req: CreateRoomRequest):
    database = await get_db()
    room_id = generate_room_id()

    room_doc = {
        "room_id": room_id,
        "name": "RPS Room",
        "status": "waiting",
        "players": [{"id": req.player_id, "name": req.player_name, "joined_at": datetime.now(timezone.utc).isoformat()}],
        "max_players": 2,
        "game_id": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    database.rooms[room_id] = room_doc

    return {
        "success": True,
        "room": {**room_doc, "_id": room_id},
        "share_url": f"/{room_id}",
    }

@app.get("/api/rooms")
async def list_rooms():
    database = await get_db()
    rooms = [r for r in database.rooms.values() if r["status"] == "waiting" and len(r["players"]) < r["max_players"]]
    return {"rooms": rooms}

@app.get("/api/rooms/{room_id}")
async def get_room(room_id: str):
    database = await get_db()
    room = database.rooms.get(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return {"success": True, "room": {**room, "_id": room_id}}

@app.post("/api/rooms/{room_id}/join")
async def join_room(room_id: str, req: JoinRoomRequest):
    database = await get_db()
    room = database.rooms.get(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    # If player already in room, return success (no-op rejoin)
    existing = [p for p in room["players"] if p["id"] == req.player_id]
    if existing:
        return {"success": True, "room": {**room, "_id": room_id}}

    if len(room["players"]) >= room["max_players"]:
        raise HTTPException(status_code=409, detail="Room is full")

    room["players"].append({"id": req.player_id, "name": req.player_name, "joined_at": datetime.now(timezone.utc).isoformat()})
    room["updated_at"] = datetime.now(timezone.utc).isoformat()

    # Check if room is now full
    if len(room["players"]) >= room["max_players"]:
        room["status"] = "playing"
        # Create game
        game_id = f"game_{database.next_id}"
        database.next_id += 1
        game_doc = {
            "room_id": room_id,
            "players": [p["id"] for p in room["players"]],
            "rounds": [{"round_number": i, "choices": [None, None], "winner": None, "completed_at": None} for i in range(1, 6)],
            "scores": [0, 0],
            "status": "playing",
            "result": None,
            "current_round": 1,
            "round_locked_in": [False, False],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        database.games[game_id] = game_doc
        room["game_id"] = game_id

        await broadcast_to_game(game_id, {
            "type": "game_state",
            "game": {**game_doc, "_id": game_id},
        })
    else:
        if room.get("game_id"):
            await broadcast_to_game(room["game_id"], {
                "type": "player_joined",
                "player_id": req.player_id,
                "player_name": req.player_name,
            })

    return {"success": True, "room": {**room, "_id": room_id}}

@app.get("/api/games/{game_id}")
async def get_game(game_id: str):
    database = await get_db()
    game = database.games.get(game_id)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    return {"success": True, "game": {**game, "_id": game_id}}

@app.post("/api/games/{game_id}/choice")
async def submit_choice(game_id: str, req: ChoiceRequest):
    database = await get_db()
    game = database.games.get(game_id)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    if game["status"] != "playing":
        raise HTTPException(status_code=400, detail="Game not active")

    player_index = None
    for i, pid in enumerate(game["players"]):
        if pid == req.player_id:
            player_index = i
            break
    if player_index is None:
        raise HTTPException(status_code=403, detail="Player not in game")
    if game["round_locked_in"][player_index]:
        raise HTTPException(status_code=409, detail="Already submitted for this round")

    round_idx = game["current_round"] - 1
    choices = list(game["rounds"][round_idx]["choices"])
    choices[player_index] = req.choice
    game["rounds"][round_idx]["choices"] = choices
    game["round_locked_in"][player_index] = True
    game["updated_at"] = datetime.now(timezone.utc).isoformat()

    await broadcast_to_game(game_id, {
        "type": "player_locked_in",
        "player_index": player_index,
    })

    if game["round_locked_in"][0] and game["round_locked_in"][1] and choices[0] and choices[1]:
        winner = determine_winner(choices[0], choices[1])
        scores = list(game["scores"])
        if winner is not None:
            scores[winner] += 1
        game["rounds"][round_idx]["winner"] = winner
        game["rounds"][round_idx]["completed_at"] = datetime.now(timezone.utc).isoformat()
        game["scores"] = scores

        await broadcast_to_game(game_id, {
            "type": "round_result",
            "round": game["current_round"],
            "choices": choices,
            "winner": winner,
            "scores": scores,
        })

        if scores[0] >= 3 or scores[1] >= 3:
            final_winner = 0 if scores[0] > scores[1] else 1
            game["status"] = "finished"
            game["result"] = {"winner": final_winner, "reason": "score"}
            await broadcast_to_game(game_id, {
                "type": "game_over",
                "winner": final_winner,
                "final_scores": scores,
                "reason": "score",
            })
        else:
            next_round = game["current_round"] + 1
            game["current_round"] = next_round
            game["round_locked_in"] = [False, False]
            await broadcast_to_game(game_id, {
                "type": "round_start",
                "round": next_round,
                "timeout_seconds": 15,
            })

    return {"success": True, "locked_in": True}

@app.post("/api/games/{game_id}/rematch")
async def request_rematch(game_id: str, req: RematchRequest):
    database = await get_db()
    game = database.games.get(game_id)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")

    await broadcast_to_game(game_id, {
        "type": "rematch_requested",
        "player_id": req.player_id,
    })

    room = database.rooms.get(game["room_id"])
    if room:
        new_game_id = f"game_{database.next_id}"
        database.next_id += 1
        new_game_doc = {
            "room_id": game["room_id"],
            "players": [p["id"] for p in room["players"]],
            "rounds": [{"round_number": i, "choices": [None, None], "winner": None, "completed_at": None} for i in range(1, 6)],
            "scores": [0, 0],
            "status": "playing",
            "result": None,
            "current_round": 1,
            "round_locked_in": [False, False],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        database.games[new_game_id] = new_game_doc
        room["game_id"] = new_game_id
        room["status"] = "playing"

        await broadcast_to_game(new_game_id, {
            "type": "rematch_started",
            "new_game_id": new_game_id,
        })

    return {"success": True}

@app.delete("/api/rooms/{room_id}/leave")
async def leave_room(room_id: str, player_id: str = Query(...)):
    database = await get_db()
    room = database.rooms.get(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    room["players"] = [p for p in room["players"] if p["id"] != player_id]
    if room.get("game_id"):
        await broadcast_to_game(room["game_id"], {
            "type": "player_left",
            "player_id": player_id,
        })

    return {"success": True}

@app.get("/health")
async def health():
    return {"status": "ok"}
