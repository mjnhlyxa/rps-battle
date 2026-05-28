# rps-battle — Component Specifications

## UI Primitives

### Button
**Purpose**: Primary and secondary actions throughout the app.
**Used on**: Home (Create/Join), WaitingRoom (Copy Link), Game (Play Again, Leave), Result (Play Again, Leave)

**Variants:**
- `primary`: `--primary` background, white text, hover brightness
- `secondary`: transparent, `--secondary` border + text
- `ghost`: transparent, `--text-secondary`, hover background
- `danger`: `--error` background, white text

**Sizes:** `sm` (14px), `md` (16px), `lg` (18px), `xl` (24px padding)

**States**: default, hover, active (scale 0.98), disabled (50% opacity), loading (spinner icon)

---

### Card
**Purpose**: Container for room listings, player panels, score displays.
**Used on**: Home (room list), WaitingRoom (player cards), Game (player panels)

**Props:**
- `className`: additional CSS classes
- `hoverable`: boolean — adds hover elevation effect
- `onClick`: optional click handler

**States**: default, hover (if hoverable), active

---

### Modal / Overlay
**Purpose**: Result overlay, "How to Play" modal, confirmation dialogs.
**Used on**: Game (RoundResult, GameOver), Home (How to Play)

**Props:**
- `isOpen`: boolean
- `onClose`: () => void
- `title`: optional string
- `children`: ReactNode
- `showCloseButton`: boolean (default: true)

**Behavior:**
- Backdrop blur + semi-transparent overlay
- Escape key closes
- Click outside closes (configurable)

---

### Badge
**Purpose**: Status indicators (room status, player count).
**Used on**: Home (room cards), Game (player status)

**Variants:**
- `success` (green) — "Waiting"
- `warning` (yellow) — "Playing"
- `error` (red) — "Full"

---

### Avatar
**Purpose**: Player representation in game room.
**Used on**: Game (player panels), WaitingRoom (player cards)

**Props:**
- `name`: string (shows initials if no image)
- `connected`: boolean (shows green/red dot)

**States:** connected (green dot), disconnected (red dot), loading (grey)

---

## Game Components

### RPCHand
**Purpose**: Individual Rock / Paper / Scissors choice button.
**Used on**: Game screen (GameBoard)

**Props:**
- `choice`: `"rock" | "paper" | "scissors"`
- `selected`: boolean — player has chosen this
- `revealed`: boolean — round result shown, choices visible
- `winner`: boolean — this hand won the round
- `loser`: boolean — this hand lost the round
- `draw`: boolean — this round was a draw
- `disabled`: boolean — cannot interact (opponent's turn or round over)
- `onClick`: () => void

**Visual:**
- Large circle (80px mobile, 100px desktop) with emoji or SVG hand
- Background color intensifies based on choice (`--rock`, `--paper`, `--scissors`)
- Selected: `--primary` ring + "Locked In!" label
- Winner: `--success` glow + scale 1.1
- Loser: `--error` tint + scale 0.95
- Draw: `--draw` tint

**States:**
- Default: interactive, full color
- Hover: slight scale up (1.05), brighter
- Selected/Locked-in: ring border, "Locked In!" label
- Revealed-Winner: green glow, bounce animation
- Revealed-Loser: red tint, slight shrink
- Revealed-Draw: yellow tint
- Disabled: 40% opacity, cursor not-allowed

---

### GameBoard
**Purpose**: Container for the 3 RPCHand choices, the central gameplay element.
**Used on**: Game screen

**Props:**
- `disabled`: boolean — prevent interaction
- `lockedIn`: boolean — player has already chosen
- `currentChoice`: `"rock" | "paper" | "scissors" | null`
- `onChoice`: (choice) => void

**Layout:**
- 3 RPCHand buttons in a horizontal row
- Equal spacing, centered
- Responsive: scales down on mobile but remains tappable

---

### ScoreBoard
**Purpose**: Shows both players' names and scores.
**Used on**: Game screen (top of play area)

**Props:**
- `players`: `[{ name: string, id: string }, { name: string, id: string }]`
- `scores`: `[number, number]`
- `playerIndex`: 0 | 1 (the current user's index)
- `currentRound`: number

**Layout:**
- Desktop: two player cards side by side, VS divider
- Mobile: stacked or inline with smaller font
- Current leader's score highlighted
- Round indicator below: "Round X of 5"

---

### WaitingRoom
**Purpose**: Pre-game waiting screen with room code and share button.
**Used on**: `/[roomId]` before opponent joins

**Props:**
- `roomId`: string
- `playerName`: string
- `playerIndex`: 0 | 1
- `opponentJoined`: boolean
- `onCopyLink`: () => void
- `onLeave`: () => void

**Layout:**
- Room code large and centered (monospace)
- "Copy Invite Link" button below code
- Player 1 card (you)
- Player 2 card (pulsing "Waiting..." animation)

---

### RoundResult
**Purpose**: Overlay showing round outcome after both players lock in.
**Used on**: Game screen (overlay after round)

**Props:**
- `round`: number
- `choices`: `["rock" | "paper" | "scissors", "rock" | "paper" | "scissors"]`
- `winner`: `0 | 1 | null` (null = draw)
- `scores`: `[number, number]`
- `playerIndex`: 0 | 1
- `onDismiss`: () => void

**Layout:**
- Full-screen semi-transparent overlay
- Centered card showing both choices (large emojis)
- Result text: "Player 1 wins!", "Player 2 wins!", "Draw!"
- Updated scores below

**Animation:**
- Overlay fades in (200ms)
- Both hands bounce in (300ms, ease-bounce)
- Winner glows (600ms)
- Auto-dismisses after 3 seconds

---

### GameOver
**Purpose**: Full-screen match result after game ends.
**Used on**: Game screen (overlay when match complete)

**Props:**
- `winner`: `0 | 1 | null` (null = draw)
- `finalScores`: `[number, number]`
- `playerIndex`: 0 | 1
- `rematchStatus`: `"idle" | "waiting" | "ready"`
- `onRematch`: () => void
- `onLeave`: () => void

**Layout:**
- Centered, large result text: "YOU WIN!" / "YOU LOSE!" / "DRAW!"
- Color-coded (success / error / warning)
- Final score display
- Per-player score breakdown
- "Play Again" (primary) and "Leave Room" (secondary) buttons
- "Opponent wants a rematch..." status text

---

### LobbyRoomCard
**Purpose**: Room listing card in the home lobby.
**Used on**: Home screen (room list)

**Props:**
- `roomId`: string
- `name`: string
- `playerCount`: number
- `maxPlayers`: number
- `onJoin`: () => void

**Layout:**
- Card with room name, player count badge, "Join" button
- Hover: slight elevation, border highlight

**States:**
- Default: room available
- Hover: elevated shadow, brighter border
- Full: "Join" button disabled, shows "Full"
