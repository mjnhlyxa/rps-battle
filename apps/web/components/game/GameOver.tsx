'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'

interface GameOverProps {
  winner: number | null
  finalScores: [number, number]
  playerIndex: 0 | 1
  rematchStatus: 'idle' | 'waiting' | 'ready'
  opponentWantsRematch: boolean
  onRematch: () => void
  onLeave: () => void
}

export function GameOver({
  winner,
  finalScores,
  playerIndex,
  rematchStatus,
  opponentWantsRematch,
  onRematch,
  onLeave,
}: GameOverProps) {
  const isWin = winner === playerIndex
  const isLose = winner !== null && winner !== null && winner !== playerIndex
  const isDraw = winner === null

  return (
    <div className="fixed inset-0 bg-bg/95 flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-surface border border-border rounded-xl p-10 md:p-12 text-center animate-bounce-in">
        {/* Title */}
        <div
          className={`font-heading text-5xl md:text-6xl font-bold mb-4 ${
            isWin ? 'text-success' : isLose ? 'text-error' : 'text-draw'
          }`}
        >
          {isWin ? 'YOU WIN!' : isLose ? 'YOU LOSE!' : 'DRAW!'}
        </div>

        {/* Score */}
        <div className="font-mono text-3xl font-bold text-text-primary mb-6">
          {finalScores[0]} — {finalScores[1]}
        </div>

        {/* Breakdown */}
        <div className="text-sm text-text-secondary mb-8 space-y-1">
          <div>
            You: {playerIndex === 0 ? finalScores[0] : finalScores[1]} rounds
          </div>
          <div>
            Opponent: {playerIndex === 1 ? finalScores[0] : finalScores[1]} rounds
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {rematchStatus === 'waiting' ? (
            <Button variant="primary" size="lg" disabled>
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Waiting for opponent...
            </Button>
          ) : (
            <Button variant="primary" size="lg" onClick={onRematch}>
              Play Again
            </Button>
          )}

          {opponentWantsRematch && rematchStatus !== 'waiting' && (
            <div className="text-sm text-secondary">Opponent wants a rematch!</div>
          )}

          <Button variant="ghost" size="md" onClick={onLeave}>
            Leave Room
          </Button>
        </div>
      </div>
    </div>
  )
}
