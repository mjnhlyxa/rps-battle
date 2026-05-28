import asyncio
import json
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse

# ─── Config ───────────────────────────────────────────────────────────────────

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://10.60.184.61:27017")
MONGODB_DB = os.getenv("MONGODB_DB", "rps_battle")

# ─── Database ─────────────────────────────────────────────────────────────────

client: Optional[AsyncIOMotorClient] = None
db = None

async def get_db():
    global client, db
    if client is None:
        client = AsyncIOMotorClient(MONGODB_URL)
        db = client[MONGODB_DB]
        # Create indexes
        await db.rooms.create_index("room_id", unique=True)
        await db.rooms.create_index([("status", 1), ("players", 1)])
        await db.rooms.create_index("created_at", expireAfterSeconds=3600)
        await db.games.create_index("room_id")
        await db.games.create_index("players")
    return db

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
    updated_at: datetime = Field(default_factory=lambda:datetime.now(timezone.utc))

# ─── SSE Subscriptions ────────────────────────────────────────────────────────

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

# ─── Request/Response Models ─────────────────────────────────────────────────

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
    await get_db()
    yield
    if client:
        client.close()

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
            # Send initial game state
            database = await get_db()
            game_doc = await database.games.find_one({"_id": game_id})
            if game_doc:
                game_doc.pop("_id", None)
                yield {"event": "game_state", "data": json.dumps({"type": "game_state", "game": game_doc})}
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
    import random, string
    database = await get_db()
    room_id = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

    room_doc = {
        "room_id": room_id,
        "name": "RPS Room",
        "status": "waiting",
        "players": [{"id": req.player_id, "name": req.player_name, "joined_at": datetime.now(timezone.utc)}],
        "max_players": 2,
        "game_id": None,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }
    result = await database.rooms.insert_one(room_doc)
    room_doc["_id"] = str(result.inserted_id)

    return {
        "success": True,
        "room": room_doc,
        "share_url": f"/{room_id}",
    }

@app.get("/api/rooms")
async def list_rooms():
    database = await get_db()
    cursor = database.rooms.find({"status": "waiting", "max_players": {"$gt": len([])}})
    rooms = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        rooms.append(doc)
    return {"rooms": rooms}

@app.get("/api/rooms/{room_id}")
async def get_room(room_id: str):
    database = await get_db()
    doc = await database.rooms.find_one({"room_id": room_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Room not found")
    doc["_id"] = str(doc["_id"])
    return {"success": True, "room": doc}

@app.post("/api/rooms/{room_id}/join")
async def join_room(room_id: str, req: JoinRoomRequest):
    database = await get_db()
    room = await database.rooms.find_one({"room_id": room_id})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    if len(room["players"]) >= room["max_players"]:
        raise HTTPException(status_code=409, detail="Room is full")

    player = Player(id=req.player_id, name=req.player_name)
    await database.rooms.update_one(
        {"room_id": room_id},
        {"$push": {"players": player.model_dump()}, "$set": {"updated_at": datetime.now(timezone.utc)}}
    )

    # Check if room is now full → create game
    updated_room = await database.rooms.find_one({"room_id": room_id})
    if len(updated_room["players"]) >= updated_room["max_players"]:
        await database.rooms.update_one(
            {"room_id": room_id},
            {"$set": {"status": "playing"}}
        )
        # Create game
        game_doc = {
            "room_id": room_id,
            "players": [p["id"] for p in updated_room["players"]],
            "rounds": [{"round_number": i, "choices": [None, None], "winner": None, "completed_at": None} for i in range(1, 6)],
            "scores": [0, 0],
            "status": "playing",
            "result": None,
            "current_round": 1,
            "round_locked_in": [False, False],
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
        }
        game_result = await database.games.insert_one(game_doc)
        game_id = str(game_result.inserted_id)
        await database.rooms.update_one({"room_id": room_id}, {"$set": {"game_id": game_id}})

        # Broadcast round_start to game subscribers
        await broadcast_to_game(game_id, {
            "type": "game_state",
            "game": {**game_doc, "_id": game_id}
        })
    else:
        # Notify subscribers that player joined
        room = await database.rooms.find_one({"room_id": room_id})
        if room and room.get("game_id"):
            await broadcast_to_game(room["game_id"], {
                "type": "player_joined",
                "player_id": req.player_id,
                "player_name": req.player_name,
            })

    updated_room = await database.rooms.find_one({"room_id": room_id})
    updated_room["_id"] = str(updated_room["_id"])
    return {"success": True, "room": updated_room}

@app.get("/api/games/{game_id}")
async def get_game(game_id: str):
    database = await get_db()
    doc = await database.games.find_one({"_id": game_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Game not found")
    doc.pop("_id", None)
    return {"success": True, "game": doc}

@app.post("/api/games/{game_id}/choice")
async def submit_choice(game_id: str, req: ChoiceRequest):
    database = await get_db()
    game = await database.games.find_one({"_id": game_id})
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

    # Update choice
    await database.games.update_one(
        {"_id": game_id},
        {
            "$set": {
                f"rounds.{round_idx}.choices": game["rounds"][round_idx]["choices"],
                f"round_locked_in.{player_index}": True,
                "updated_at": datetime.now(timezone.utc),
            }
        }
    )

    # Build new choices
    new_choices = list(game["rounds"][round_idx]["choices"])
    new_choices[player_index] = req.choice

    # Update the specific choice
    await database.games.update_one(
        {"_id": game_id},
        {"$set": {f"rounds.{round_idx}.choices": new_choices, "updated_at": datetime.now(timezone.utc)}}
    )

    # Refresh game
    game = await database.games.find_one({"_id": game_id})

    # Broadcast locked_in
    await broadcast_to_game(game_id, {
        "type": "player_locked_in",
        "player_index": player_index,
    })

    # Check if both locked in
    locked = game["round_locked_in"]
    choices_now = game["rounds"][round_idx]["choices"]

    if locked[0] and locked[1] and choices_now[0] and choices_now[1]:
        # Resolve round
        winner = determine_winner(choices_now[0], choices_now[1])
        scores = list(game["scores"])
        if winner is not None:
            scores[winner] += 1

        await database.games.update_one(
            {"_id": game_id},
            {
                "$set": {
                    f"rounds.{round_idx}.winner": winner,
                    f"rounds.{round_idx}.completed_at": datetime.now(timezone.utc),
                    "scores": scores,
                    "updated_at": datetime.now(timezone.utc),
                }
            }
        )

        game = await database.games.find_one({"_id": game_id})

        await broadcast_to_game(game_id, {
            "type": "round_result",
            "round": game["current_round"],
            "choices": choices_now,
            "winner": winner,
            "scores": scores,
        })

        # Check if game over
        if scores[0] >= 3 or scores[1] >= 3:
            final_winner = 0 if scores[0] > scores[1] else 1
            await database.games.update_one(
                {"_id": game_id},
                {"$set": {"status": "finished", "result": {"winner": final_winner, "reason": "score"}, "updated_at": datetime.now(timezone.utc)}}
            )
            await broadcast_to_game(game_id, {
                "type": "game_over",
                "winner": final_winner,
                "final_scores": scores,
                "reason": "score",
            })
        else:
            # Next round
            next_round = game["current_round"] + 1
            await database.games.update_one(
                {"_id": game_id},
                {"$set": {"current_round": next_round, "round_locked_in": [False, False], "updated_at": datetime.now(timezone.utc)}}
            )
            await broadcast_to_game(game_id, {
                "type": "round_start",
                "round": next_round,
                "timeout_seconds": 15,
            })

    return {"success": True, "locked_in": True}

@app.post("/api/games/{game_id}/rematch")
async def request_rematch(game_id: str, req: RematchRequest):
    database = await get_db()
    game = await database.games.find_one({"_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")

    await broadcast_to_game(game_id, {
        "type": "rematch_requested",
        "player_id": req.player_id,
    })

    # Create new game for the same room
    room = await database.rooms.find_one({"room_id": game["room_id"]})
    if room:
        new_game_doc = {
            "room_id": game["room_id"],
            "players": [p["id"] for p in room["players"]],
            "rounds": [{"round_number": i, "choices": [None, None], "winner": None, "completed_at": None} for i in range(1, 6)],
            "scores": [0, 0],
            "status": "playing",
            "result": None,
            "current_round": 1,
            "round_locked_in": [False, False],
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
        }
        game_result = await database.games.insert_one(new_game_doc)
        new_game_id = str(game_result.inserted_id)
        await database.rooms.update_one({"room_id": game["room_id"]}, {"$set": {"game_id": new_game_id, "status": "playing"}})

        await broadcast_to_game(new_game_id, {
            "type": "rematch_started",
            "new_game_id": new_game_id,
        })

    return {"success": True}

@app.delete("/api/rooms/{room_id}/leave")
async def leave_room(room_id: str, player_id: str = Query(...)):
    database = await get_db()
    room = await database.rooms.find_one({"room_id": room_id})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    await database.rooms.update_one(
        {"room_id": room_id},
        {"$pull": {"players": {"id": player_id}}}
    )

    if room.get("game_id"):
        await broadcast_to_game(room["game_id"], {
            "type": "player_left",
            "player_id": player_id,
        })

    return {"success": True}

@app.get("/health")
async def health():
    return {"status": "ok"}
