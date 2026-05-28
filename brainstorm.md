# rps-battle — Brainstorm

> Status: Draft | Created: 2026-05-29

## Overview
rps-battle is a real-time online Rock-Paper-Scissors game where players compete in 1v1 matches. The game is designed to be instant — no signup required, join a room in under 5 seconds, and battle friends or strangers. The experience is fast, social, and replayable.

## Game Concept
- **Genre**: Arcade / Real-time Multiplayer
- **Platform**: Web browser — desktop primary, mobile responsive
- **Session length**: Quick 1-3 minute matches (best of 5 rounds)
- **Multiplayer**: Real-time 1v1 with room codes, public lobby
- **Account required**: No — anonymous play by default (player ID stored in localStorage)

## Target Audience
- Casual gamers looking for quick competitive fun
- Friends wanting a quick distraction via shared room link
- Anyone who wants near-instant matchmaking without account creation

## Core Gameplay Loop
1. Player lands on homepage → clicks "Play" → gets assigned a room
2. Waits for opponent (or shares room code to invite a friend)
3. Both players simultaneously choose Rock, Paper, or Scissors
4. Round result displayed with animation
5. Best of 5 rounds determines match winner
6. Players can rematch or find new opponents

## Features

### Must-Have (MVP)
- Room-based matchmaking (create/join via 6-character room code)
- Real-time game state sync via WebSocket (Socket.io)
- Simultaneous reveal (both players lock in, then reveal together)
- Best-of-5 round system with score tracking
- Win/loss/draw statistics per session (localStorage)
- Share room link (copy to clipboard)
- Public lobby showing available waiting rooms
- Responsive UI for mobile and desktop

### Nice-to-Have (Post-MVP)
- Animated RPS icons (hand gestures)
- Sound effects for wins/losses
- Player avatars (emoji picker)
- Match history stored in MongoDB (authenticated users)
- Global leaderboard

### Out of Scope
- Account/authentication system — using anonymous IDs only
- Tournament mode — future feature
- Spectator mode — deferred
- Mobile native apps — web only

## User Experience Goals
- **Time to first game**: Target < 10 seconds from landing to first move. No signup, no tutorial required to start.
- **Onboarding**: Rules are self-evident (RPS is universal), one-line explanation on homepage
- **Mobile**: Fully playable on phone screen, large tap targets for RPS choices
- **Accessibility**: Keyboard navigable (1/2/3 keys for Rock/Paper/Scissors), sufficient color contrast

## Social & Virality Features
- Share link for a specific room (room code embedded in URL)
- Public lobby to browse available rooms
- "Copy Room Link" one-click button

## Data to Persist
- **Room state**: players, rounds, scores, round history — stored in MongoDB, TTL index to auto-delete rooms after 1 hour
- **Move history**: per-round choices (for replay/debugging)
- **Player identity**: anonymous ID (UUID) stored in localStorage
- **Lobby state**: active rooms with waiting players — polled via `GET /api/rooms` every 10 seconds from client

## Technical Feasibility Assessment

### Straightforward
- Next.js static pages + API routes
- FastAPI WebSocket endpoint for game events
- MongoDB for game state persistence
- Room code generation (6-char alphanumeric)

### Complex or Risky
- **Real-time sync**: Ensuring both players see simultaneous reveal requires careful event ordering. Must use server-authoritative timestamps.
- **Connection drops**: Handling mid-game disconnects gracefully (opponent wins by default after 30s timeout)
- **Lobby sync**: Keeping public lobby accurate across multiple server instances requires Pub/Sub or change streams

### Open Questions
- Should the server enforce simultaneous reveal, or allow sequential reveals with a reveal deadline?
- How to handle rematch if opponent disconnects?
- Single FastAPI server or multiple with Redis?

## Competitive Landscape
- rpsbattle.com, rockpaperscissors.io — both exist but are often slow to load or have intrusive ads
- This version differentiates by: zero friction (no signup), instant rooms via shareable link, clean mobile-first UI, server-authoritative fair play
