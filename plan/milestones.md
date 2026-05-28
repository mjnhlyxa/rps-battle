# rps-battle — Implementation Milestones

## Phase 1: Foundation (Day 1)
**Goal**: Core game mechanics working with WebSocket sync

- [ ] Initialize Bun monorepo structure (`apps/web`, `apps/api`)
- [ ] Set up MongoDB connection in FastAPI
- [ ] Implement room creation/listing REST endpoints
- [ ] Implement WebSocket room join/leave
- [ ] Implement RPS choice submission and round resolution
- [ ] Basic Next.js frontend with room join flow
- [ ] WebSocket client in Next.js connecting to FastAPI
- [ ] Basic UI: lobby page, waiting room, game board

## Phase 2: Gameplay Polish (Day 2)
**Goal**: Complete game loop with all edge cases

- [ ] Simultaneous reveal logic (server waits for both players)
- [ ] Best-of-5 scoring system
- [ ] Round timeout handling (15s per round)
- [ ] Disconnect detection and 30s timeout
- [ ] Game over detection and result display
- [ ] Rematch request flow
- [ ] Score display and round history
- [ ] Copy room link functionality

## Phase 3: Visual Polish (Day 3)
**Goal**: Appealing, responsive, animated UI

- [ ] RPS hand icons (SVG or emoji)
- [ ] Round result animation (bounce, glow)
- [ ] Winner/loser visual feedback
- [ ] Mobile-responsive layout (375px+)
- [ ] Loading and connection states
- [ ] Error handling UI (connection lost, room full, etc.)

## Phase 4: Deployment (Day 4)
**Goal**: Live on Vercel with GitHub CI

- [ ] Push to GitHub (mjnhlyxa/rps-battle)
- [ ] Configure Vercel project with environment variables
- [ ] Set up MongoDB indexes
- [ ] Verify WebSocket works on production
- [ ] End-to-end test on production URL
- [ ] GitHub Actions CI pipeline

## Phase 5: Post-Launch (Future)
**Features** for future iteration:
- Sound effects (win/loss/draw)
- Player avatars / name customization
- Match history (authenticated users)
- Global leaderboard
- Tournament mode
