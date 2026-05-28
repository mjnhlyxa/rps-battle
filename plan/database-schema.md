# rps-battle — Database Schema Design

> **C4 Level**: 3 — Component Specification (Database)

## 1. Database Overview

### 1.1 Technology
- **Database**: MongoDB 6.x
- **Driver**: Motor 3.3+ (async Python driver)
- **Host**: MongoDB 10.60.184.61:27017
- **Database Name**: `rps_battle`

### 1.2 Collections Summary
| Collection | Purpose | Est. Doc Size | Growth Rate |
|------------|---------|---------------|-------------|
| rooms | Active game rooms | ~800B | ~100/day |
| games | Active and completed games | ~2KB | ~100/day |

## 2. Schema Definitions

### 2.1 Room Schema

```python
# apps/api/models/room.py
from datetime import datetime, timezone
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorCollection
from pydantic import BaseModel, Field

class Player(BaseModel):
    id: str                           # UUID v4 from localStorage
    name: str = "Anonymous"
    joined_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Room(BaseModel):
    id: Optional[str] = None         # MongoDB _id as string
    room_id: str                      # 6-char alphanumeric, unique index
    name: str = "RPS Room"
    status: str = "waiting"           # "waiting" | "playing" | "finished"
    players: list[Player] = []
    max_players: int = 2
    game_id: Optional[str] = None     # Set when game starts
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RoomCollection:
    def __init__(self, db):
        self.collection: AsyncIOMotorCollection = db["rooms"]

    async def create(self, name: str = "RPS Room") -> Room:
        import random, string
        room_id = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        room = Room(room_id=room_id, name=name)
        result = await self.collection.insert_one(room.model_dump(exclude={"id"}))
        room.id = str(result.inserted_id)
        return room

    async def find_by_room_id(self, room_id: str) -> Optional[Room]:
        doc = await self.collection.find_one({"room_id": room_id})
        return Room(**doc) if doc else None

    async def list_open(self) -> list[Room]:
        cursor = self.collection.find({"status": "waiting", "max_players": {"$gt": len(self.players)}})
        return [Room(**doc) async for doc in cursor]

    async def add_player(self, room_id: str, player: Player) -> Optional[Room]:
        room = await self.find_by_room_id(room_id)
        if not room or len(room.players) >= room.max_players:
            return None
        room.players.append(player)
        room.updated_at = datetime.now(timezone.utc)
        await self.collection.update_one(
            {"room_id": room_id},
            {"$push": {"players": player.model_dump()}, "$set": {"updated_at": room.updated_at}}
        )
        return room

    async def remove_player(self, room_id: str, player_id: str) -> bool:
        result = await self.collection.update_one(
            {"room_id": room_id},
            {"$pull": {"players": {"id": player_id}}}
        )
        return result.modified_count > 0

    async def set_status(self, room_id: str, status: str) -> bool:
        result = await self.collection.update_one(
            {"room_id": room_id},
            {"$set": {"status": status, "updated_at": datetime.now(timezone.utc)}}
        )
        return result.modified_count > 0
```

### 2.2 Game Schema

```python
# apps/api/models/game.py
from datetime import datetime, timezone
from typing import Optional, Literal
from motor.motor_asyncio import AsyncIOMotorCollection
from pydantic import BaseModel, Field

Choice = Literal["rock", "paper", "scissors"]

class Round(BaseModel):
    round_number: int
    choices: list[Optional[Choice]] = [None, None]  # [player0, player1]
    winner: Optional[int] = None  # 0, 1, or None (draw)
    completed_at: Optional[datetime] = None

class Game(BaseModel):
    id: Optional[str] = None
    room_id: str
    players: list[str] = []         # [player0_id, player1_id]
    rounds: list[Round] = []
    scores: list[int] = [0, 0]
    status: str = "playing"         # "playing" | "finished"
    result: Optional[dict] = None   # {"winner": 0|1|null, "reason": "score"}
    current_round: int = 1
    round_locked_in: list[bool] = [False, False]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GameCollection:
    def __init__(self, db):
        self.collection: AsyncIOMotorCollection = db["games"]

    async def create(self, room_id: str, players: list[str]) -> Game:
        game = Game(room_id=room_id, players=players, rounds=[Round(round_number=i) for i in range(1, 6)])
        result = await self.collection.insert_one(game.model_dump(exclude={"id", "rounds"}))
        game.id = str(result.inserted_id)
        # Insert rounds as subdocuments
        await self.collection.update_one(
            {"_id": result.inserted_id},
            {"$set": {"rounds": [r.model_dump() for r in game.rounds]}}
        )
        return game

    async def find_by_id(self, game_id: str) -> Optional[Game]:
        doc = await self.collection.find_one({"_id": game_id})
        return Game(**doc) if doc else None

    async def submit_choice(self, game_id: str, player_index: int, choice: Choice) -> Optional[Game]:
        game = await self.find_by_id(game_id)
        if not game or game.status != "playing":
            return None
        if game.round_locked_in[player_index]:
            return None  # Already submitted

        # Update choice
        round_idx = game.current_round - 1
        game.rounds[round_idx].choices[player_index] = choice
        game.round_locked_in[player_index] = True

        await self.collection.update_one(
            {"_id": game_id},
            {
                "$set": {
                    f"rounds.{round_idx}.choices": game.rounds[round_idx].choices,
                    f"round_locked_in.{player_index}": True,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )
        return game

    async def resolve_round(self, game_id: str) -> Optional[Game]:
        game = await self.find_by_id(game_id)
        if not game:
            return None

        round_idx = game.current_round - 1
        choices = game.rounds[round_idx].choices

        if None in choices:
            return None  # Both haven't chosen

        winner = determine_winner(choices[0], choices[1])
        if winner is not None:
            game.scores[winner] += 1
        game.rounds[round_idx].winner = winner
        game.rounds[round_idx].completed_at = datetime.now(timezone.utc)

        # Check if game is over (best of 5 = first to 3)
        if game.scores[0] >= 3 or game.scores[1] >= 3:
            game.status = "finished"
            game.result = {
                "winner": 0 if game.scores[0] > game.scores[1] else 1,
                "reason": "score"
            }
        else:
            # Start next round
            game.current_round += 1
            game.round_locked_in = [False, False]

        await self.collection.update_one(
            {"_id": game_id},
            {"$set": {
                "scores": game.scores,
                "rounds": [r.model_dump() for r in game.rounds],
                "current_round": game.current_round,
                "round_locked_in": game.round_locked_in,
                "status": game.status,
                "result": game.result,
                "updated_at": datetime.now(timezone.utc)
            }}
        )
        return game

def determine_winner(a: Choice, b: Choice) -> Optional[int]:
    """Returns 0 if player 0 wins, 1 if player 1 wins, None if draw"""
    if a == b:
        return None
    wins = {"rock": "scissors", "paper": "rock", "scissors": "paper"}
    return 0 if wins[a] == b else 1
```

## 3. Indexes

```javascript
// Create indexes on MongoDB
db.rooms.createIndex({ "room_id": 1 }, { unique: true });
db.rooms.createIndex({ "status": 1, "players": 1 });
db.rooms.createIndex({ "created_at": 1 }, { expireAfterSeconds: 3600 }); // TTL 1h

db.games.createIndex({ "_id": 1 });
db.games.createIndex({ "room_id": 1 });
db.games.createIndex({ "players": 1 });
```

## 4. Query Patterns

| Query | Collection | Index Used |
|-------|-----------|------------|
| Get room by room_id | rooms | `room_id_1` (unique) |
| List open rooms | rooms | `status_1_players_1` |
| Get game by _id | games | `_id_1` |
| Get game by room | games | `room_id_1` |
| TTL auto-delete | rooms | `created_at_1` (TTL) |

## 5. Data Retention

| Data Type | Retention | Auto-Delete |
|-----------|-----------|-------------|
| Active rooms | Until game ends or 1h after creation | TTL index (1h) |
| Finished games | 90 days | Manual cleanup or TTL |
| Empty/abandoned rooms | 1 hour | TTL index |
