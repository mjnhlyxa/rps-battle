# Acceptance Criteria — rps-battle

> **Status**: Draft | Created: 2026-05-29 | Based on: plan/ + design/
> **Format**: Given-When-Then (BDD)
> **Total ACs**: 41

---

## Table of Contents
1. [Anonymous Identity](#1-anonymous-identity)
2. [Room Management](#2-room-management)
3. [Core Gameplay](#3-core-gameplay)
4. [Real-time Updates](#4-real-time-updates)
5. [Mobile Experience](#5-mobile-experience)
6. [Error Handling](#6-error-handling)
7. [Data Persistence](#7-data-persistence)

---

## 1. Anonymous Identity

### AC-ID-001: Anonymous player ID is generated on first visit
**Given**: Player opens the game for the first time (no localStorage data)
**When**: The game page loads
**Then**: A unique UUID (v4) is generated and stored in localStorage as `rps_battle_player_id`

### AC-ID-002: Player ID persists across page reloads
**Given**: Player has a `rps_battle_player_id` in localStorage
**When**: Player reloads the page or opens a new browser tab with the same origin
**Then**: The same `rps_battle_player_id` is retrieved from localStorage and used

### AC-ID-003: Default player name is "Anonymous"
**Given**: Player has no name set in localStorage
**When**: Player joins a room or creates a game
**Then**: The player name displays as "Anonymous" by default

### AC-ID-004: Player can set a custom name
**Given**: Player is on the lobby page or waiting room
**When**: Player enters a custom name and confirms
**Then**: The name is stored in localStorage as `rps_battle_player_name` and used in all rooms

---

## 2. Room Management

### AC-ROOM-001: Player can create a public room
**Given**: Player is on the lobby page (/)
**When**: Player clicks "+ Create Room"
**Then**: A new public room is created in MongoDB, and the player is redirected to `/[roomId]`

### AC-ROOM-002: Room code is 6-character alphanumeric
**Given**: Player creates a room
**Then**: The room's `room_id` field is exactly 6 characters from `[A-Z0-9]`

### AC-ROOM-003: Share URL is displayed after room creation
**Given**: Player just created a room with code "ABC123"
**Then**: The URL `https://[domain]/ABC123` is shown and copyable

### AC-ROOM-004: Room appears in public room list
**Given**: Player created a room named "Test Room"
**When**: Any user visits the lobby page
**Then**: "Test Room" appears in the Open Rooms list with status "Waiting"

### AC-ROOM-005: Player can join room from room list
**Given**: Player A created a room; Player B is on the lobby page
**When**: Player B clicks "Join" on Player A's room card
**Then**: Player B is redirected to `/[roomId]` and joins the room

### AC-ROOM-006: Joining via direct URL works
**Given**: Player A created a room with code "XYZ789"
**When**: Player B opens `https://[domain]/XYZ789`
**Then**: Player B joins the room and sees the waiting room

### AC-ROOM-007: Room with 2 players does not accept a third
**Given**: A room has 2 players already
**When**: A third player tries to join via URL or room list
**Then**: An error "Room is full" is shown, and the player is redirected to the lobby

### AC-ROOM-008: Player can leave a room
**Given**: Player is in a waiting room
**When**: Player clicks "Leave Room"
**Then**: The player is removed from the room and redirected to the lobby

### AC-ROOM-009: Player can copy invite link
**Given**: Player is in a waiting room with code "ABC123"
**When**: Player clicks "Copy Invite Link"
**Then**: The URL `https://[domain]/ABC123` is copied to the clipboard, and a "Copied!" confirmation appears

---

## 3. Core Gameplay

### AC-GAME-001: Game starts when both players are in the room
**Given**: A room has 2 players
**When**: The second player joins the room
**Then**: The game status changes to "playing", both players see the game screen, and "Round 1 of 5" is displayed

### AC-GAME-002: Player can select Rock
**Given**: Player is on the game screen with an active round
**When**: Player clicks the Rock button (✊)
**Then**: The Rock button shows a "Locked In!" state, the player's choice is submitted to the server

### AC-GAME-003: Player can select Paper
**Given**: Player is on the game screen with an active round
**When**: Player clicks the Paper button (✋)
**Then**: The Paper button shows a "Locked In!" state, the player's choice is submitted to the server

### AC-GAME-004: Player can select Scissors
**Given**: Player is on the game screen with an active round
**When**: Player clicks the Scissors button (✌)
**Then**: The Scissors button shows a "Locked In!" state, the player's choice is submitted to the server

### AC-GAME-005: Choice cannot be changed after locking in
**Given**: Player has locked in a choice (Rock)
**When**: Player clicks a different choice (Paper)
**Then**: The action is ignored — the original choice (Rock) remains locked in

### AC-GAME-006: Server waits for both choices before revealing
**Given**: Player 1 has locked in Paper; Player 2 has not yet chosen
**When**: Player 1 watches the game screen
**Then**: Player 1 sees "Waiting for opponent..." and the round result is not shown

### AC-GAME-007: Both choices revealed simultaneously
**Given**: Both players have locked in their choices (Player 1: Paper, Player 2: Rock)
**When**: The server receives both choices
**Then**: Both choices are revealed to both players at the same time

### AC-GAME-008: Rock beats Scissors
**Given**: Player 1 chooses Rock and Player 2 chooses Scissors
**When**: Round result is computed
**Then**: Player 1 wins the round, their score increases by 1

### AC-GAME-009: Scissors beats Paper
**Given**: Player 1 chooses Scissors and Player 2 chooses Paper
**When**: Round result is computed
**Then**: Player 1 wins the round, their score increases by 1

### AC-GAME-010: Paper beats Rock
**Given**: Player 1 chooses Paper and Player 2 chooses Rock
**When**: Round result is computed
**Then**: Player 1 wins the round, their score increases by 1

### AC-GAME-011: Same choice results in a draw
**Given**: Both players choose the same option (e.g., both choose Rock)
**When**: Round result is computed
**Then**: No player wins — the round is a draw, scores remain unchanged

### AC-GAME-012: Round result shown for 3 seconds then advances
**Given**: Both players have locked in and the round result is displayed
**When**: 3 seconds pass
**Then**: The round result overlay disappears and the next round begins

### AC-GAME-013: First to win 3 rounds wins the match
**Given**: Player 1's score is 2 and they win the next round
**When**: The round result is processed
**Then**: The game ends, result "You Win!" is displayed for Player 1

### AC-GAME-014: Match result screen shows final scores
**Given**: A match has ended with Player 1 winning 3-1
**When**: The game over screen appears
**Then**: "YOU WIN!" is displayed, along with "3 — 1" as the final score

### AC-GAME-015: Player can request rematch after game over
**Given**: A game has just ended
**When**: Player clicks "Play Again"
**Then**: A rematch request is sent to the server

### AC-GAME-016: Game restarts when both players request rematch
**Given**: Both players have clicked "Play Again"
**When**: The server processes both rematch requests
**Then**: A new game is created, both players see "Round 1 of 5" on the game screen

### AC-GAME-017: Opponent rematch status shown
**Given**: Player has clicked "Play Again" but the opponent has not
**When**: The server broadcasts the rematch status
**Then**: Player sees "Waiting for opponent..." on the "Play Again" button

### AC-GAME-018: Player who disconnects loses by default after 30 seconds
**Given**: Player 1 disconnects from the game (WebSocket/SSE closes)
**When**: 30 seconds pass without Player 1 reconnecting
**Then**: The game ends, Player 2 wins by default, and "Opponent disconnected — You win!" is shown

---

## 4. Real-time Updates

### AC-RT-001: Opponent's choice submission appears via SSE
**Given**: Player 1 has locked in Rock; Player 2 has not yet chosen
**When**: Player 2 locks in Scissors
**Then**: Player 1 sees the round result (Player 1 wins — Rock beats Scissors)

### AC-RT-002: Round result pushed to both players simultaneously
**Given**: Both players have locked in their choices
**When**: The server broadcasts the round result
**Then**: Both players see the same round result at approximately the same time

### AC-RT-003: Score updates immediately after round result
**Given**: Player 1 has 1 point and wins a round
**When**: Round result is processed
**Then**: Player 1's score immediately updates to 2 for both players

### AC-RT-004: Game state restored on SSE reconnect
**Given**: A game is in progress; Player 1's SSE connection drops
**When**: Player 1 reconnects via SSE
**Then**: Player 1 receives the full current game state (round number, scores, locked-in status)

### AC-RT-005: Polling fallback activates on SSE failure
**Given**: Player 1's SSE connection fails and does not reconnect
**When**: 3 seconds pass without SSE events
**Then**: Player 1's client starts polling `GET /api/games/{game_id}` every 3 seconds

### AC-RT-006: Room list updates via polling
**Given**: Player A is on the lobby page while Player B creates a room
**When**: Player A's lobby page polls `GET /api/rooms`
**Then**: Player B's new room appears in Player A's room list

---

## 5. Mobile Experience

### AC-MOB-001: Game is playable at 375px viewport width
**Given**: Player opens the game on a mobile device with 375px width
**When**: Player plays through the full game flow (create room, join, play)
**Then**: No horizontal scrolling is required at any step

### AC-MOB-002: RPS hand buttons are at least 80x80px on mobile
**Given**: Player is on a mobile device at 375px width
**When**: Player views the game screen
**Then**: Each Rock/Paper/Scissors button is at least 80x80px

### AC-MOB-003: All text is legible on mobile without zooming
**Given**: Player is on a mobile device at 375px width
**When**: Player loads any screen (lobby, waiting, game)
**Then**: All text is readable without needing to pinch-zoom

### AC-MOB-004: Touch targets for buttons are at least 44x44px
**Given**: Player is on a mobile device
**When**: Player taps buttons (Create Room, Join, Copy Link)
**Then**: All interactive button areas are at least 44x44px

---

## 6. Error Handling

### AC-ERR-001: Non-existent room shows error message
**Given**: Player opens a link to a room that does not exist (e.g., `/NONAME`)
**When**: The server processes the join request
**Then**: "Room does not exist" message is displayed, with a button to return to lobby

### AC-ERR-002: Network error shows retry option
**Given**: Player is in an active game and loses network connectivity
**When**: An API call fails due to network error
**Then**: An error message "Connection lost. Reconnecting..." is displayed

### AC-ERR-003: Loading state shown while fetching rooms
**Given**: Player is on the lobby page
**When**: The room list is being fetched
**Then**: A loading skeleton or spinner is displayed in the room list area

### AC-ERR-004: Room full shows appropriate message
**Given**: Player tries to join a room that is already full (2 players)
**When**: The server rejects the join request
**Then**: "Room is full" message is shown, with an option to return to the lobby

### AC-ERR-005: Invalid choice rejected
**Given**: Player tries to submit a choice that is not rock/paper/scissors
**When**: The server validates the choice
**Then**: The server returns error 400, and the client shows "Invalid choice"

---

## 7. Data Persistence

### AC-PERSIST-001: Room state persists in MongoDB
**Given**: Player A creates a room named "Test"
**When**: The room document is saved
**Then**: The room exists in MongoDB with name "Test", status "waiting", and correct player data

### AC-PERSIST-002: Game state persists in MongoDB
**Given**: A game is in progress with round 3 underway
**When**: A round result is processed
**Then**: The game document in MongoDB is updated with the new round data and scores

### AC-PERSIST-003: Completed game result persists
**Given**: A match ends with final scores [3, 1]
**When**: The game over event is processed
**Then**: The game document in MongoDB has status "finished" and the final scores stored

### AC-PERSIST-004: Room auto-deleted after 1 hour of inactivity
**Given**: A room was created but never had a game start
**When**: 1 hour passes with no activity
**Then**: The room document is automatically removed from MongoDB (TTL index)

---

## AC Summary

| AC ID | Feature | Priority | Tested |
|-------|---------|----------|--------|
| AC-ID-001 | Anonymous ID generation | Must Have | ❌ |
| AC-ID-002 | Player ID persists across reloads | Must Have | ❌ |
| AC-ID-003 | Default name "Anonymous" | Must Have | ❌ |
| AC-ID-004 | Custom player name | Nice to Have | ❌ |
| AC-ROOM-001 | Create public room | Must Have | ❌ |
| AC-ROOM-002 | Room code is 6-char alphanumeric | Must Have | ❌ |
| AC-ROOM-003 | Share URL displayed | Must Have | ❌ |
| AC-ROOM-004 | Room in public list | Must Have | ❌ |
| AC-ROOM-005 | Join from room list | Must Have | ❌ |
| AC-ROOM-006 | Join via direct URL | Must Have | ❌ |
| AC-ROOM-007 | Room rejects 3rd player | Must Have | ❌ |
| AC-ROOM-008 | Leave room | Must Have | ❌ |
| AC-ROOM-009 | Copy invite link | Must Have | ❌ |
| AC-GAME-001 | Game starts with 2 players | Must Have | ❌ |
| AC-GAME-002 | Select Rock | Must Have | ❌ |
| AC-GAME-003 | Select Paper | Must Have | ❌ |
| AC-GAME-004 | Select Scissors | Must Have | ❌ |
| AC-GAME-005 | Cannot change choice after lock-in | Must Have | ❌ |
| AC-GAME-006 | Server waits for both choices | Must Have | ❌ |
| AC-GAME-007 | Simultaneous reveal | Must Have | ❌ |
| AC-GAME-008 | Rock beats Scissors | Must Have | ❌ |
| AC-GAME-009 | Scissors beats Paper | Must Have | ❌ |
| AC-GAME-010 | Paper beats Rock | Must Have | ❌ |
| AC-GAME-011 | Same choice = draw | Must Have | ❌ |
| AC-GAME-012 | Round result shown 3s then advances | Must Have | ❌ |
| AC-GAME-013 | First to 3 wins | Must Have | ❌ |
| AC-GAME-014 | Match result shows final score | Must Have | ❌ |
| AC-GAME-015 | Request rematch | Must Have | ❌ |
| AC-GAME-016 | Game restarts on mutual rematch | Must Have | ❌ |
| AC-GAME-017 | Opponent rematch status shown | Must Have | ❌ |
| AC-GAME-018 | Disconnect loses by default (30s) | Must Have | ❌ |
| AC-RT-001 | SSE: opponent choice appears | Must Have | ❌ |
| AC-RT-002 | SSE: round result to both simultaneously | Must Have | ❌ |
| AC-RT-003 | SSE: score updates immediately | Must Have | ❌ |
| AC-RT-004 | SSE reconnect restores state | Must Have | ❌ |
| AC-RT-005 | Polling fallback on SSE failure | Must Have | ❌ |
| AC-RT-006 | Lobby polling updates room list | Must Have | ❌ |
| AC-MOB-001 | Playable at 375px | Must Have | ❌ |
| AC-MOB-002 | RPS buttons 80x80px mobile | Must Have | ❌ |
| AC-MOB-003 | Text legible without zoom | Must Have | ❌ |
| AC-MOB-004 | Touch targets 44x44px | Must Have | ❌ |
| AC-ERR-001 | Non-existent room error | Must Have | ❌ |
| AC-ERR-002 | Network error retry | Must Have | ❌ |
| AC-ERR-003 | Loading state for rooms | Must Have | ❌ |
| AC-ERR-004 | Room full message | Must Have | ❌ |
| AC-ERR-005 | Invalid choice rejected | Must Have | ❌ |
| AC-PERSIST-001 | Room persists in MongoDB | Must Have | ❌ |
| AC-PERSIST-002 | Game state persists | Must Have | ❌ |
| AC-PERSIST-003 | Completed game result persists | Must Have | ❌ |
| AC-PERSIST-004 | Room TTL 1h | Must Have | ❌ |

## Notes
- AC-ID-004 (custom name) is Nice to Have for MVP; all others are Must Have
- SSE refers to `GET /api/games/{game_id}/stream` Server-Sent Events endpoint
- "Must Have" ACs block launch; "Nice to Have" ACs can ship without
- All API endpoints return JSON with `{ success: boolean, ... }` envelope
