# rps-battle — Security Considerations

> **C4 Level**: 3 — Security Design Components

## 1. Anonymous Player Identity

- **UUID v4** generated client-side and stored in `localStorage`
- No PII (Personally Identifiable Information) collected
- Player names are optional, default to "Anonymous"
- No authentication, no accounts, no cookies beyond session

## 2. Room Code Security

- 6-character alphanumeric (36^6 = 2.1 billion combinations)
- Not sequential or predictable (cryptographically random)
- Room codes are not guessable in practical attack scenarios
- Rate limiting on room creation (10/minute per IP)

## 3. Input Validation

### 3.1 WebSocket Messages
```python
from pydantic import BaseModel, validator

class ChoiceMessage(BaseModel):
    type: str = "choice"
    choice: str

    @validator('choice')
    def choice_valid(cls, v):
        if v not in ('rock', 'paper', 'scissors'):
            raise ValueError('Invalid choice')
        return v
```

### 3.2 REST Request Validation
```python
from pydantic import BaseModel

class JoinRoomRequest(BaseModel):
    player_id: str
    player_name: str = "Anonymous"
    @validator('player_id')
    def valid_uuid(cls, v):
        try:
            uuid.UUID(v)
            return v
        except ValueError:
            raise ValueError('Invalid player_id format')
```

## 4. Server-Authoritative Game Logic

- **All game logic runs on the server** — client never computes winners
- Client sends `choice` via WebSocket
- Server stores choice, determines winner, broadcasts result
- Client cannot override or skip round logic
- Prevents cheating via client modification

## 5. WebSocket Connection Limits

- 1 WebSocket connection per player per room (enforced server-side)
- If player tries to connect again, old connection is closed
- Maximum 10 connections per IP (rate limiting)

## 6. CORS Configuration

```python
# apps/api/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://rps-battle.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 7. Environment Variables

```
MONGODB_URL=mongodb://10.60.184.61:27017
MONGODB_DB=rps_battle
NEXT_PUBLIC_WS_URL=wss://rps-battle.vercel.app
```

No secrets or API keys exposed (no third-party auth).

## 8. Data Isolation

- Each room has isolated player list
- Player can only interact with rooms they're in (room_id validation on every WS message)
- MongoDB collection-level access control not needed (single-tenant use case)

## 9. Rate Limiting

| Endpoint | Limit |
|----------|-------|
| POST /api/rooms | 10/minute per IP |
| WS /ws/rooms/{room_id} | 1 per player per room |
| All other API | 60/minute per IP |

## 10. Vulnerabilities Mitigated

| Threat | Mitigation |
|--------|-----------|
| Player impersonation | Player ID validated against room membership |
| Room takeover | Only players in room can send game messages |
| Choice manipulation | Server-authoritative validation |
| Denial of Service | Rate limiting + connection limits |
| WebSocket injection | Pydantic validation on all incoming messages |
