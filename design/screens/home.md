# Home / Lobby Screen

**Route**: `/`
**Purpose**: Entry point — create a room or join an existing one.

## Layout (Desktop — 1024px+)

```
+--------------------------------------------------------------+
|  [Logo] rps-battle                           [How to Play]   |
+--------------------------------------------------------------+
|                                                              |
|                     ROCK PAPER SCISSORS                      |
|                     Play instantly online                     |
|                                                              |
|                  [ + Create Room ]  (primary)                 |
|                                                              |
+--------------------------------------------------------------+
|  OPEN ROOMS                                                 |
+--------------------------------------------------------------+
|  +-------------------------------------------------------+  |
|  | Room Name        | Players         | Status  | [Join] |  |
|  +-------------------------------------------------------+  |
|  | Game with friends | 1/2 players   | Waiting |  Join  |  |
|  | Casual room       | 1/2 players   | Waiting |  Join  |  |
|  | ...               | ...            | ...     |  ...   |  |
|  +-------------------------------------------------------+  |
|                                                              |
|  (Empty state: "No open rooms. Be the first to create one!") |
+--------------------------------------------------------------+
```

## Layout (Mobile — 375px)

```
+----------------------------+
| rps-battle     [How to Play]|
+----------------------------+
|                            |
|  ROCK PAPER SCISSORS      |
|  Play instantly online    |
|                            |
|  [ + Create Room ]         |
|                            |
+----------------------------+
| OPEN ROOMS                 |
+----------------------------+
| [Room Card]                |
| [Room Card]                |
| [Room Card]                |
+----------------------------+
```

## Elements

| Element | Description | Behavior |
|---------|-------------|----------|
| Logo / Title | "rps-battle" branding | Static |
| "How to Play" | Link/modal explaining RPS rules | Opens modal on click |
| Create Room Button | Primary CTA | Click → creates room → redirects to `/[roomId]` |
| Room Card | Shows open room info | Click "Join" → joins room → redirects |
| Room Name | Name set by room creator | Static |
| Player Count | "1/2 players" badge | Updates live via polling |
| Join Button | Secondary button | Joins the room |

## States

- **Default**: Room list loaded, showing open rooms
- **Loading**: Skeleton placeholders while fetching rooms
- **Empty**: "No open rooms. Be the first to create one!" message + CTA still visible
- **Error**: "Failed to load rooms. Try again." with retry button
