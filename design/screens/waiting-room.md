# Waiting Room Screen

**Route**: `/[roomId]`
**Purpose**: Share room link, wait for opponent to join.

## Layout (Desktop + Mobile — shared)

```
+----------------------------+
|  [← Back]   Room: ABC123  |
+----------------------------+
|                            |
|       Waiting Room         |
|                            |
|   +--------------------+   |
|   |   YOUR ROOM CODE   |   |
|   |      ABC123         |   |
|   |  (large, mono)     |   |
|   +--------------------+   |
|                            |
|   [Copy Invite Link]        |
|   (copies URL to clipboard)|
|                            |
+----------------------------+
|   YOUR OPPONENT            |
|   +--------------------+   |
|   | Player 1: Minh    |   | ← You
|   +--------------------+   |
|   | Player 2: ...     |   | ← Pulsing "Waiting"
|   +--------------------+   |
+----------------------------+
|   [Leave Room]             |
+----------------------------+
```

## Elements

| Element | Description | Behavior |
|---------|-------------|----------|
| Back button | Returns to lobby | Confirms if in game, goes back if waiting |
| Room Code | 6-char alphanumeric code | Large monospace font, central focus |
| Copy Invite Link | Button | Copies `rps-battle.vercel.app/ABC123` to clipboard, shows "Copied!" |
| Player 1 Card | Shows your name | Static once joined |
| Player 2 Card | Shows opponent | Pulsing animation while "Waiting..." |
| Leave Room | Secondary button | Returns to home/lobby |

## States

- **Waiting for opponent**: Player 2 slot shows pulsing "Waiting..." animation
- **Opponent joined**: Both player cards shown, 3-second countdown overlay, then transitions to game
- **Room full**: If room already has 2 players, shows "Room is full" message, redirects to lobby
- **Room not found**: "Room does not exist" message

## Key Interactions

**Copy Invite Link flow:**
1. User clicks "Copy Invite Link"
2. Button text changes to "Copied!" with checkmark
3. After 2 seconds, reverts to "Copy Invite Link"
4. URL is now in clipboard

**Opponent joins:**
1. SSE pushes `player_joined` event
2. Player 2 card immediately populates
3. 3-second countdown overlay appears: "Game starting in 3... 2... 1..."
4. Overlay dismisses, game screen appears
