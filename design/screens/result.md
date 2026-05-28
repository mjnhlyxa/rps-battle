# Game — Result Screen

**Route**: `/[roomId]` (overlay on game screen when match ends)
**Purpose**: Show match result, offer rematch or leave.

## Layout (Desktop + Mobile — shared, full-screen overlay)

```
+----------------------------+
|                            |
|                            |
|        YOU WIN!            |  ← or "YOU LOSE!" or "DRAW!"
|       Final Score          |
|        3  —  1             |
|                            |
|   +--------------------+   |
|   |  Minh (You):  3   |   |
|   |  Lan (Opponent): 1 |   |
|   +--------------------+   |
|                            |
|   [ Play Again ]           |  ← primary
|   [ Leave Room ]           |  ← secondary
|                            |
|   Opponent wants a rematch | ← shown if opponent clicked first
|                            |
+----------------------------+
```

## Elements

| Element | Description | Behavior |
|---------|-------------|----------|
| Result banner | "YOU WIN!" / "YOU LOSE!" / "DRAW!" | Large, centered, color-coded |
| Final score | "3 — 1" format | Mono font, large |
| Score breakdown | Per-player round wins | Small, detailed |
| Play Again button | Primary CTA | Sends rematch request |
| Leave Room button | Secondary | Returns to lobby |
| Opponent rematch indicator | "Opponent wants a rematch..." | Shown when opponent clicked first |

## States

- **Rematch pending**: Player clicked "Play Again", button shows "Waiting for opponent..."
- **Rematch ready**: Both clicked "Play Again", countdown to new game starts
- **Opponent disconnected**: "Opponent left. You win by default!" shown, only "Leave Room" available

## Key Interactions

**Play Again:**
1. Player clicks "Play Again"
2. POST to `/api/games/{game_id}/rematch`
3. Button changes to "Waiting for opponent..."
4. If opponent already wants rematch → new game starts immediately
5. If opponent doesn't respond in 30s → "Opponent didn't respond" with Leave button

**Leave Room:**
1. Player clicks "Leave Room"
2. Confirmation only if mid-game
3. Redirects to Home / Lobby (`/`)
