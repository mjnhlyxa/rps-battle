# rps-battle — State Management Design

> **C4 Level**: 3 — State Management Components

## 1. State Categories

### 1.1 Server State (Persisted in MongoDB)
- Room state (players, status, room_id)
- Game state (rounds, scores, choices)
- These are the source of truth

### 1.2 Client State (In-Memory React)
- UI state (modals, selected choice, animation states)
- Connection state (WebSocket open/closed/reconnecting)
- Local player identity (UUID from localStorage)

### 1.3 URL State
- Room ID (shareable via URL path `/XYZ789`)

## 2. State Management Approach

### 2.1 SSE + REST State (Vercel-Compatible)

```typescript
// apps/web/components/game/useGameSSE.ts
'use client';
import { useState, useEffect, useCallback, useRef } from 'react';

export type GameState = {
  roomId: string;
  playerIndex: 0 | 1;
  players: [{ id: string; name: string }, { id: string; name: string }] | [];
  status: 'waiting' | 'playing' | 'finished';
  currentRound: number;
  scores: [number, number];
  rounds: Round[];
  roundLockedIn: [boolean, boolean];
  result: { winner: number; reason: string } | null;
};

export function useGameSSE(gameId: string) {
  const [gameState, setGameState] = useState<GameState>(...);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const playerId = getPlayerId();

  const connect = useCallback(() => {
    const sseUrl = `/api/games/${gameId}/stream?player_id=${playerId}`;
    const es = new EventSource(sseUrl);
    eventSourceRef.current = es;

    es.onopen = () => setConnected(true);
    es.onerror = () => {
      setConnected(false);
      // Fallback to polling every 3s
      pollingInterval = setInterval(fetchGameState, 3000);
    };

    es.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      switch (msg.type) {
        case 'game_state':
          setGameState(prev => ({ ...prev, ...msg.game, playerIndex: determinePlayerIndex(msg.game, playerId) }));
          break;
        case 'player_locked_in':
          setGameState(prev => {
            const newLocked = [...prev.roundLockedIn] as [boolean, boolean];
            newLocked[msg.player_index] = true;
            return { ...prev, roundLockedIn: newLocked };
          });
          break;
        case 'round_result':
          setGameState(prev => {
            const newRounds = [...prev.rounds];
            newRounds[msg.round - 1] = { round_number: msg.round, choices: msg.choices, winner: msg.winner, completed_at: new Date() };
            return { ...prev, scores: msg.scores as [number, number], rounds: newRounds };
          });
          break;
        case 'game_over':
          setGameState(prev => ({ ...prev, status: 'finished', result: msg }));
          break;
        // ... handle all event types
      }
    };
  }, [gameId, playerId]);

  const fetchGameState = useCallback(async () => {
    const res = await fetch(`/api/games/${gameId}`);
    if (res.ok) {
      const game = await res.json();
      setGameState(prev => ({ ...prev, ...game }));
    }
  }, [gameId]);

  const sendChoice = useCallback(async (choice: 'rock' | 'paper' | 'scissors') => {
    await fetch(`/api/games/${gameId}/choice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: playerId, choice }),
    });
  }, [gameId, playerId]);

  useEffect(() => {
    connect();
    return () => {
      eventSourceRef.current?.close();
      clearInterval(pollingInterval);
    };
  }, [connect]);

  return { gameState, connected, error, sendChoice, requestRematch, leave };
}
```

### 2.2 Player Identity

```typescript
// apps/web/lib/player.ts
import { v4 as uuidv4 } from 'uuid';

const PLAYER_ID_KEY = 'rps_battle_player_id';

export function getPlayerId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = uuidv4();
    localStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export function getPlayerName(): string {
  if (typeof window === 'undefined') return 'Anonymous';
  return localStorage.getItem('rps_battle_player_name') || 'Anonymous';
}

export function setPlayerName(name: string) {
  localStorage.setItem('rps_battle_player_name', name);
}
```

### 2.2 React Query for REST (optional polling fallback)

```typescript
// apps/web/lib/queryClient.ts
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

// Usage for room list:
const { data: rooms } = useQuery({
  queryKey: ['rooms'],
  queryFn: () => fetch('/api/rooms').then(r => r.json()),
  refetchInterval: 10000, // 10s polling for lobby
});
```
