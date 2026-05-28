# rps-battle — User Flow

## Screen Map

```
[Home / Lobby]
  │
  ├── [Create Room] ────────────→ [Waiting Room / Game — Waiting]
  │                                      │
  │                                (opponent joins via link or lobby)
  │                                      ↓
  │                               [Game — Playing]
  │                                      │
  │                              (best of 5 rounds)
  │                                      ↓
  │                               [Game — Result]
  │                                      │
  │                         ┌────────────┴────────────┐
  │                         ↓                          ↓
  │                   [Play Again]               [Leave Room]
  │                   (rematch)                      ↓
  │                         ↓                   [Home / Lobby]
  │                  [Game — Playing]
  │
  ├── [Join Room via Link] ─────────→ [Waiting Room / Game — Waiting]
  │                                        (if room full/waiting for opponent)
  │                                        (if game in progress → spectate or "Game in progress")
  │
  └── [Browse Public Rooms] → [Room List] → [Join Room] → [Waiting Room / Game]
```

## Screen Descriptions

### 1. Home / Lobby (`/`)
**Purpose**: Entry point, create or find a game room.

**What user sees:**
- Game title + tagline
- "Create Room" primary button
- List of public rooms (name, player count, join button)
- Empty state if no rooms available

**Actions:**
- Click "Create Room" → creates room, redirects to `/[roomId]`
- Click "Join" on a room card → joins room, redirects to `/[roomId]`
- Share URL directly → opens `/[roomId]`

---

### 2. Waiting Room (`/[roomId]`)
**Purpose**: Pre-game screen — share link, wait for opponent.

**What user sees:**
- Room name + code (large, readable)
- "Copy Invite Link" button
- Player 1 shown, Player 2 slot empty with pulsing "Waiting for opponent..."
- "Leave Room" button

**When opponent joins:**
- Both player names shown
- 3-second countdown: "Game starting in 3... 2... 1..."
- Transitions to Game — Playing

**Actions:**
- Click "Copy Invite Link" → copies URL to clipboard, shows "Copied!"
- Click "Leave Room" → returns to Home / Lobby

---

### 3. Game — Playing (`/[roomId]`)
**Purpose**: Active gameplay screen.

**What user sees:**
- Top: ScoreBoard (Player 1 score — VS — Player 2 score, current round indicator)
- Center: GameBoard (3 large RPS choice buttons — Rock, Paper, Scissors)
- Bottom: "Waiting for opponent..." overlay when opponent is choosing
- After both choose: RoundResult overlay (3 seconds, auto-dismiss)

**States:**
- **Choosing**: Player clicks a hand → button shows "Locked In!" state
- **Waiting for opponent**: After locking in, player sees spinner/"Waiting..."
- **Both locked in**: RoundResult shown (both choices revealed, winner announced)
- **Round timeout**: If 15s passes, uncommitted player loses the round

**Actions:**
- Click Rock / Paper / Scissors hand → submits choice, locked-in state shown
- No undo after lock-in (by design — simultaneous reveal)

---

### 4. Game — Result (`/[roomId]`)
**Purpose**: Match over, show final result + rematch option.

**What user sees:**
- Large result banner: "You Win!" / "You Lose!" / "Draw!"
- Final score display
- "Play Again" button (requests rematch)
- "Leave Room" button
- "Opponent wants a rematch..." status if opponent clicked rematch first

**When both request rematch:**
- New game created, transitions to Game — Playing with new game state

**Actions:**
- Click "Play Again" → sends rematch request
- Click "Leave Room" → returns to Home / Lobby

---

## Navigation

- No top navigation bar during gameplay (distraction-free)
- Room ID is always in the URL — shareable
- "Leave Room" available on all game screens (visible but not prominent)
