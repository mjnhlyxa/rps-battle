'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { getPlayerId, getPlayerName } from '@/lib/player'
import { WaitingRoom } from '@/components/game/WaitingRoom'
import { GameBoard } from '@/components/game/GameBoard'
import { ScoreBoard } from '@/components/game/ScoreBoard'
import { RoundResult } from '@/components/game/RoundResult'
import { GameOver } from '@/components/game/GameOver'
import { Button } from '@/components/ui/Button'
import type { Room, Game, GameEvent, Choice } from '@/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function GamePage({ params }: { params: { roomId: string } }) {
  const router = useRouter()
  const roomId = params.roomId

  const [room, setRoom] = useState<Room | null>(null)
  const [game, setGame] = useState<Game | null>(null)
  const [playerIndex, setPlayerIndex] = useState<0 | 1>(0)
  const [currentChoice, setCurrentChoice] = useState<Choice | null>(null)
  const [lockedIn, setLockedIn] = useState(false)
  const [roundResult, setRoundResult] = useState<{
    round: number
    choices: [Choice, Choice]
    winner: number | null
    scores: [number, number]
  } | null>(null)
  const [gameOver, setGameOver] = useState<{
    winner: number | null
    finalScores: [number, number]
  } | null>(null)
  const [rematchStatus, setRematchStatus] = useState<"idle" | "waiting" | "ready">("idle")
  const [opponentWantsRematch, setOpponentWantsRematch] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [opponentDisconnected, setOpponentDisconnected] = useState(false)

  const playerId = getPlayerId()
  const playerName = getPlayerName()

  // Refs for stable callbacks
  const eventSourceRef = useRef<EventSource | null>(null)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const gameIdRef = useRef<string | null>(null)
  const rematchStatusRef = useRef<string>('idle')

  // Sync rematchStatus ref
  useEffect(() => { rematchStatusRef.current = rematchStatus }, [rematchStatus])

  // ─── Game State via REST ─────────────────────────────────────────────────

  const fetchGameState = useCallback(async (gId: string) => {
    try {
      const data = await api.getGame(gId)
      if (data.game) {
        const g = data.game
        setGame(g)
        const idx = g.players.indexOf(playerId)
        if (idx !== -1) setPlayerIndex(idx as 0 | 1)
        if (g.status === 'finished' && g.result) {
          setGameOver({ winner: g.result.winner, finalScores: g.scores })
        }
      }
    } catch { /* ignore */ }
  }, [playerId])

  // ─── SSE Connection ───────────────────────────────────────────────────

  const connectSSE = useCallback((gameId: string) => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }

    const es = new EventSource(`${API_URL}/api/games/${gameId}/stream?player_id=${playerId}`)
    eventSourceRef.current = es

    es.onopen = () => { setLoading(false) }

    es.onerror = () => {
      // Fall back to polling
      if (!pollIntervalRef.current) {
        pollIntervalRef.current = setInterval(async () => {
          if (gameIdRef.current) {
            await fetchGameState(gameIdRef.current)
          }
        }, 3000)
      }
    }

    es.onmessage = (event) => {
      try {
        const msg: GameEvent = JSON.parse(event.data)
        if (msg.type === 'game_state' && msg.game) {
          const g = msg.game
          setGame(g)
          const idx = g.players.indexOf(playerId)
          if (idx !== -1) setPlayerIndex(idx as 0 | 1)
          if (g.status === 'finished' && g.result) {
            setGameOver({ winner: g.result.winner, finalScores: g.scores })
          }
        } else if (msg.type === 'round_result') {
          setRoundResult({ round: msg.round, choices: msg.choices, winner: msg.winner, scores: msg.scores })
          setLockedIn(false)
          setCurrentChoice(null)
        } else if (msg.type === 'game_over') {
          setGameOver({ winner: msg.winner, finalScores: msg.final_scores })
          setLockedIn(false)
        } else if (msg.type === 'round_start') {
          setRoundResult(null)
          setLockedIn(false)
          setCurrentChoice(null)
        } else if (msg.type === 'player_joined') {
          setCountdown(3)
        } else if (msg.type === 'player_left') {
          setOpponentDisconnected(true)
        } else if (msg.type === 'rematch_requested' && msg.player_id !== playerId) {
          setOpponentWantsRematch(true)
          if (rematchStatusRef.current === 'waiting') setRematchStatus('ready')
        } else if (msg.type === 'rematch_started') {
          setRematchStatus('idle')
          setOpponentWantsRematch(false)
          setGameOver(null)
          setRoundResult(null)
          setLockedIn(false)
          setCurrentChoice(null)
          gameIdRef.current = msg.new_game_id
          connectSSE(msg.new_game_id)
        }
      } catch { /* ignore */ }
    }
  }, [playerId, fetchGameState])

  // ─── Countdown ────────────────────────────────────────────────────

  useEffect(() => {
    if (countdown === null) return
    if (countdown <= 0) { setCountdown(null); return }
    const t = setTimeout(() => setCountdown(c => c !== null ? c - 1 : null), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  // ─── Init ────────────────────────────────────────────────────────

  useEffect(() => {
    let pollGame: ReturnType<typeof setInterval> | null = null

    const init = async () => {
      try {
        // Get room
        const roomData = await api.getRoom(roomId)
        setRoom(roomData.room)

        // Join if not already in room
        let currentRoom = roomData.room
        if (!currentRoom.players.find((p: { id: string }) => p.id === playerId)) {
          try {
            const joinData = await api.joinRoom(roomId, playerId, playerName)
            currentRoom = joinData.room
            setRoom(currentRoom)
          } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : String(e)
            if (msg.includes('full')) {
              // Already in room — fetch current room state
              const recheck = await api.getRoom(roomId)
              currentRoom = recheck.room
              setRoom(currentRoom)
            }
          }
        }

        // If game exists, fetch state and connect SSE
        if (currentRoom.game_id) {
          gameIdRef.current = currentRoom.game_id
          await fetchGameState(currentRoom.game_id)
          connectSSE(currentRoom.game_id)
          setLoading(false)
          return
        }

        // No game yet — poll for game creation
        setLoading(false)
        pollGame = setInterval(async () => {
          try {
            const r = await api.getRoom(roomId)
            setRoom(r.room)
            if (r.room.game_id && (!gameIdRef.current || gameIdRef.current !== r.room.game_id)) {
              gameIdRef.current = r.room.game_id
              await fetchGameState(r.room.game_id)
              connectSSE(r.room.game_id)
              if (pollGame) clearInterval(pollGame)
            }
          } catch { /* ignore */ }
        }, 2000)

      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        if (msg.includes('not found') || msg.includes('404')) {
          setError('Room does not exist or has been deleted.')
        } else {
          setError(msg)
        }
        setLoading(false)
      }
    }

    init()

    return () => {
      eventSourceRef.current?.close()
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
      if (pollGame) clearInterval(pollGame)
    }
  }, [roomId, playerId, playerName, connectSSE, fetchGameState])

  // ─── Actions ────────────────────────────────────────────────────

  const handleChoice = async (choice: Choice) => {
    if (lockedIn || !game) return
    setCurrentChoice(choice)
    setLockedIn(true)
    try {
      await api.submitChoice(game._id || gameIdRef.current || '', playerId, choice)
    } catch {
      setLockedIn(false)
      setCurrentChoice(null)
    }
  }

  const handleRematch = async () => {
    if (!game) return
    setRematchStatus('waiting')
    try {
      await api.requestRematch(game._id || gameIdRef.current || '', playerId)
    } catch {
      setRematchStatus('idle')
    }
  }

  const handleLeave = async () => {
    try { await api.leaveRoom(roomId, playerId) } catch { /* ignore */ }
    router.push('/')
  }

  const handleDismissRoundResult = useCallback(() => { setRoundResult(null) }, [])

  // ─── Render ────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <div className="text-text-secondary text-sm">Connecting...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <div className="text-5xl mb-4">😕</div>
        <h1 className="font-heading text-2xl font-bold mb-2">Room Not Found</h1>
        <p className="text-text-secondary mb-6">{error}</p>
        <Button variant="primary" onClick={() => router.push('/')}>Back to Lobby</Button>
      </div>
    )
  }

  // Countdown overlay
  if (countdown !== null && game?.status !== 'playing') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="text-6xl mb-6 animate-bounce-in">🎮</div>
        <div className="font-heading text-2xl font-bold mb-2">Opponent joined!</div>
        <div className="font-heading text-5xl font-bold text-primary">
          {countdown > 0 ? `${countdown}...` : 'GO!'}
        </div>
      </div>
    )
  }

  // Waiting room — shown only when there's no active game
  if (!game || game.status !== 'playing') {
    if (!room) return null
    return <WaitingRoom room={room} playerId={playerId} onLeave={handleLeave} />
  }

  // Game screen
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <Button variant="ghost" size="sm" onClick={handleLeave}>← Leave</Button>
        <div className="font-mono text-sm text-text-secondary">Room: {roomId}</div>
        <div className="text-sm text-text-secondary">Round {game.current_round} of 5</div>
      </div>

      {/* Score */}
      <div className="pt-6 pb-4">
        <ScoreBoard
          players={[
            { name: game.players[0] === playerId ? 'You' : 'P1' },
            { name: game.players[1] === playerId ? 'You' : 'P2' },
          ]}
          scores={game.scores}
          playerIndex={playerIndex}
          currentRound={game.current_round}
        />
      </div>

      {/* Board */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-8">
        <div className="text-center mb-8">
          <div className="font-heading text-sm text-text-secondary uppercase tracking-widest mb-1">Rock Paper Scissors</div>
          <div className="text-text-muted text-sm">
            {lockedIn ? 'Waiting for opponent...' : 'Choose your move'}
          </div>
        </div>
        <GameBoard disabled={lockedIn} lockedIn={lockedIn} currentChoice={currentChoice} onChoice={handleChoice} />
      </div>

      {/* Waiting overlay */}
      {lockedIn && (
        <div className="fixed bottom-0 left-0 right-0 bg-surface/90 backdrop-blur-sm py-4 text-center">
          <span className="inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
          <span className="text-text-secondary text-sm">Waiting for opponent...</span>
        </div>
      )}

      {/* Round Result */}
      {roundResult && (
        <RoundResult
          round={roundResult.round}
          choices={roundResult.choices}
          winner={roundResult.winner}
          scores={roundResult.scores}
          playerIndex={playerIndex}
          onDismiss={handleDismissRoundResult}
        />
      )}

      {/* Game Over */}
      {gameOver && (
        <GameOver
          winner={gameOver.winner}
          finalScores={gameOver.finalScores}
          playerIndex={playerIndex}
          rematchStatus={rematchStatus}
          opponentWantsRematch={opponentWantsRematch}
          onRematch={handleRematch}
          onLeave={handleLeave}
        />
      )}
    </div>
  )
}
