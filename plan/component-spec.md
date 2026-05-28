# rps-battle — Component Specifications

> **C4 Level**: 3 — UI Component Specifications

## 1. UI Components Overview

### 1.1 Component Hierarchy
```
apps/web/components/
├── ui/
│   ├── Button.tsx
│   ├── Modal.tsx
│   └── Card.tsx
└── game/
    ├── RPCHand.tsx          # Rock / Paper / Scissors choice button
    ├── GameBoard.tsx        # Three-choice selector
    ├── WaitingRoom.tsx      # Pre-game waiting screen
    ├── RoundResult.tsx      # Round outcome display
    ├── ScoreBoard.tsx       # Both players' scores
    ├── GameOver.tsx         # Match result + rematch
    └── LobbyRoomCard.tsx    # Room listing in lobby
```

## 2. UI Primitives

### 2.1 Button
```typescript
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'ghost' | 'danger';
  size: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
}
```

**States:**
- Default: solid background based on variant
- Hover: slight brightness increase
- Active/Pressed: slight scale down (0.98)
- Disabled: 50% opacity, cursor-not-allowed
- Loading: spinner icon, disabled

### 2.2 Modal
```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
}
```

**Behavior:**
- Backdrop blur with semi-transparent overlay
- Escape key closes
- Click outside closes
- Focus trap when open

### 2.3 Card
```typescript
interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
  onClick?: () => void;
}
```

## 3. Game Components

### 3.1 RPCHand — Individual RPS Choice Button
```typescript
interface RPCHandProps {
  choice: 'rock' | 'paper' | 'scissors';
  selected?: boolean;
  disabled?: boolean;
  revealed?: boolean;        // Show the hand (when round result is in)
  winner?: boolean;         // This hand won the round
  loser?: boolean;          // This hand lost the round
  draw?: boolean;           // Draw round
  onClick: () => void;
}
```

**Visual:**
- Rock: closed fist emoji or SVG hand
- Paper: open palm emoji or SVG hand
- Scissors: peace/scissors emoji or SVG hand
- Large tap target: 80x80px minimum on mobile
- Selected state: ring/border highlight
- Revealed state: full color, slight bounce animation
- Winner: green glow + scale up
- Loser: red desaturated

### 3.2 GameBoard — RPS Selection Panel
```typescript
interface GameBoardProps {
  disabled?: boolean;         // Prevent interaction (waiting for opponent)
  lockedIn?: boolean;         // Player has locked in
  onChoice: (choice: 'rock' | 'paper' | 'scissors') => void;
}
```

**Layout:**
- Three RPCHand buttons in a row (horizontal on desktop, horizontal or wrap on mobile)
- Responsive: 3 buttons always visible without scrolling
- Clear visual feedback when a choice is selected and locked in

### 3.3 WaitingRoom — Pre-Game Screen
```typescript
interface WaitingRoomProps {
  roomId: string;
  playerName: string;
  playerIndex: 0 | 1;
  onCopyLink: () => void;
  onLeave: () => void;
}
```

**Content:**
- Room code display (large, readable)
- "Copy Invite Link" button
- "Waiting for opponent..." message with pulsing animation
- When opponent joins: "Opponent joined! Game starting..." then redirect
- Leave button

### 3.4 RoundResult — Round Outcome Display
```typescript
interface RoundResultProps {
  round: number;
  choices: ['rock' | 'paper' | 'scissors', 'rock' | 'paper' | 'scissors'] | [null, null];
  winner: 0 | 1 | null;  // null = draw
  scores: [number, number];
  playerIndex: 0 | 1;
}
```

**Content:**
- Shows both players' choices side by side (revealed simultaneously)
- "Player 1 wins this round!" or "Draw!" message
- Updated score display
- Auto-dismisses after 3 seconds or on tap

**Animation:**
- Both hands appear with bounce
- Winner hand glows green and scales up
- Loser hand fades slightly

### 3.5 ScoreBoard — Score Display
```typescript
interface ScoreBoardProps {
  scores: [number, number];
  playerNames: [string, string];
  playerIndex: 0 | 1;     // Which player is the current user
  currentRound: number;
}
```

**Layout:**
- Player 1 score — rounds won (pips or numbers)
- "VS" divider
- Player 2 score — rounds won
- Current round indicator (e.g., "Round 3 of 5")
- Highlight the current leader

### 3.6 GameOver — Match Result Screen
```typescript
interface GameOverProps {
  winner: 0 | 1 | null;   // null = draw
  finalScores: [number, number];
  playerIndex: 0 | 1;
  onRematch: () => void;
  onLeave: () => void;
}
```

**Content:**
- "You Win!" / "You Lose!" / "It's a Draw!" banner
- Final score display
- "Play Again" button (requests rematch)
- "Leave Room" button
- Other player's rematch status ("Opponent wants to rematch...")

### 3.7 LobbyRoomCard — Room Listing
```typescript
interface LobbyRoomCardProps {
  roomId: string;
  name: string;
  playerCount: number;
  maxPlayers: number;
  onJoin: () => void;
}
```

**Layout:**
- Room name
- Player count badge ("1/2 players")
- "Join" button
- Hover state: slight elevation

## 4. Pages

### 4.1 Lobby Page (`/`)
- Hero: "rps-battle — Rock Paper Scissors Online"
- "Create Room" button → creates room and redirects to `/[roomId]`
- Room list: grid of LobbyRoomCards for open rooms
- Empty state: "No open rooms. Be the first to create one!"

### 4.2 Game Page (`/[roomId]`)
- Header: Room name/code, leave button
- ScoreBoard at top
- GameBoard in center (or WaitingRoom if waiting)
- RoundResult overlay when round resolves
- GameOver overlay when match ends
