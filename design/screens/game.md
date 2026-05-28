# Game — Playing Screen

**Route**: `/[roomId]`
**Purpose**: Core gameplay — choose Rock, Paper, or Scissors, see round results.

## Layout (Desktop — 1024px+)

```
+--------------------------------------------------------------+
|  [← Leave]        Room: ABC123           Round 3 of 5       |
+--------------------------------------------------------------+
|                                                              |
|   +----------------+    :    +----------------+            |
|   | Player 1       |    :    | Player 2       |            |
|   | Minh           |    :    | Lan            |            |
|   | Score: 2       |    :    | Score: 1       |            |
|   +----------------+    :    +----------------+            |
|                                                              |
+--------------------------------------------------------------+
|                        ROCK PAPER SCISSORS                   |
|                         Choose your move                     |
+--------------------------------------------------------------+
|                                                              |
|     +--------+       +--------+       +--------+            |
|     |  ROCK |       | PAPER  |       |SCISSORS|            |
|     |  ✊️   |       |  ✋️   |       |  ✌️   |            |
|     +--------+       +--------+       +--------+            |
|     (large tap       (large tap       (large tap            |
|      target)          target)          target)              |
|                                                              |
+--------------------------------------------------------------+
|                    [ Waiting for opponent... ]                |  ← Overlay when opponent choosing
+--------------------------------------------------------------+
```

## Layout (Mobile — 375px)

```
+----------------------------+
| [Leave]   Round 3 of 5    |
+----------------------------+
| Player 1: 2  |  Player 2: 1 |
| Minh         |  Lan          |
+----------------------------+
|                            |
|   ROCK PAPER SCISSORS      |
|                            |
|  +------+ +------+ +------+|
|  | ROCK | |PAPER | |SCISS || ← smaller but still tappable
|  |  ✊️  | |  ✋️  | |  ✌️  ||
|  +------+ +------+ +------+|
|                            |
+----------------------------+
```

## Elements

| Element | Description | Behavior |
|---------|-------------|----------|
| Leave button | Top-left, subtle | Confirms and returns to lobby |
| Room code | Top-center | Room ID for reference |
| Round indicator | Top-right | "Round X of 5" |
| Player panels | Left/right sides | Name, score, connection status |
| GameBoard | Center | 3 large RPS hand buttons |
| RPCHand (×3) | Large tappable buttons | Click to lock in choice |
| Waiting overlay | Full-screen semi-transparent | Appears when waiting for opponent's choice |
| RoundResult overlay | Center modal | Appears after both lock in, shows result + choices |
| ScoreBoard | Top center | Shows both players' current scores |

## States

### Choosing state (normal)
- All 3 hands are interactive (not faded, not disabled)
- Tap/click → hand gets "locked-in" state → choice submitted

### Locked-in state (you've chosen)
- Your chosen hand shows "Locked In!" label and glow
- Other two hands fade to 50% opacity, non-interactive
- "Waiting for opponent..." text shown

### Waiting for opponent (both chosen)
- RoundResult overlay appears
- Both hands shown with "revealed" animation (bounce in)
- Winner hand glows green, loser fades/red-tinted, draw = yellow
- 3-second auto-dismiss

### Game Over
- Full GameOver overlay replaces GameBoard
- "You Win!" / "You Lose!" / "Draw!" banner
- Final score
- Rematch + Leave buttons

## Key Interactions

**Choosing a hand:**
1. Player taps Rock / Paper / Scissors
2. Immediate visual feedback: hand "selects" (scale + glow)
3. POST request sent to `/api/games/{game_id}/choice`
4. On success: hand stays selected, "Locked In!" label
5. On error: hand un-selects, error toast shown

**Round result reveal:**
1. Both players locked in → SSE pushes `round_result`
2. Overlay fades in (200ms)
3. Both hands bounce in from bottom (300ms ease-bounce)
4. Winner determined, winner hand glows green (600ms)
5. Score updates (number ticks up)
6. After 3s, overlay fades out
7. If game over (a player reached 3), transition to GameOver

**Opponent timeout (15s):**
1. Round timer shows countdown in UI
2. If player doesn't choose in 15s: round awarded to opponent
3. `round_result` event received with `timeout: true`
4. Your hand shown as greyed-out/omitted
5. Opponent's choice revealed, you lose the round
