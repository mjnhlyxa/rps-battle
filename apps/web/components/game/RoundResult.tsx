'use client'

import React, { useEffect } from 'react'
import type { Choice } from '@/types'

const HAND_EMOJI: Record<Choice, string> = {
  rock: '✊',
  paper: '✋',
  scissors: '✌',
}

interface RoundResultProps {
  round: number
  choices: [Choice, Choice]
  winner: number | null
  scores: [number, number]
  playerIndex: 0 | 1
  onDismiss: () => void
}

export function RoundResult({ round, choices, winner, scores, playerIndex, onDismiss }: RoundResultProps) {
  const isWin = winner === playerIndex
  const isLose = winner !== null && winner !== playerIndex
  const isDraw = winner === null

  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000)
    return () => clearTimeout(timer)
  }, [onDismiss])

  return (
    <div className="fixed inset-0 bg-bg/85 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-surface border border-border rounded-xl p-8 md:p-10 text-center animate-bounce-in min-w-[300px]">
        {/* Result Text */}
        <div
          className={`font-heading text-3xl font-bold mb-6 ${
            isWin ? 'text-success' : isLose ? 'text-error' : 'text-draw'
          }`}
        >
          {isWin ? 'You win this round!' : isLose ? 'You lose this round!' : 'Draw!'}
        </div>

        {/* Choices */}
        <div className="flex justify-center items-center gap-6 mb-6">
          <div className="flex flex-col items-center gap-2">
            <div className="text-5xl animate-bounce-in">{HAND_EMOJI[choices[0]]}</div>
            <span className="text-xs text-text-secondary uppercase">
              {playerIndex === 0 ? 'You' : 'Opponent'}
            </span>
          </div>

          <div className="text-text-muted font-heading text-xl font-bold">vs</div>

          <div className="flex flex-col items-center gap-2">
            <div className="text-5xl animate-bounce-in" style={{ animationDelay: '0.1s' }}>
              {HAND_EMOJI[choices[1]]}
            </div>
            <span className="text-xs text-text-secondary uppercase">
              {playerIndex === 1 ? 'You' : 'Opponent'}
            </span>
          </div>
        </div>

        {/* Score */}
        <div className="text-text-secondary">
          Score: <span className="font-mono font-bold">{scores[0]}</span>{' '}
          <span className="text-text-muted">—</span>{' '}
          <span className="font-mono font-bold">{scores[1]}</span>
        </div>
      </div>
    </div>
  )
}
