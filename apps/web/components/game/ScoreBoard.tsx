'use client'

import React from 'react'

interface ScoreBoardProps {
  players: [PlayerInfo, PlayerInfo]
  scores: [number, number]
  playerIndex: 0 | 1
  currentRound: number
}

interface PlayerInfo {
  name: string
}

export function ScoreBoard({ players, scores, playerIndex, currentRound }: ScoreBoardProps) {
  return (
    <div className="flex items-center justify-center gap-6 md:gap-10">
      <div className={`text-center ${playerIndex === 0 ? 'opacity-100' : 'opacity-70'}`}>
        <div className="text-xs text-text-secondary mb-1">
          {playerIndex === 0 ? 'You' : players[0]?.name || 'Player 1'}
        </div>
        <div className="font-heading text-4xl md:text-5xl font-bold text-primary leading-none">
          {scores[0]}
        </div>
      </div>

      <div className="text-center">
        <div className="text-xs text-text-muted mb-1">Round</div>
        <div className="font-heading text-2xl md:text-3xl font-bold text-text-secondary leading-none">
          {currentRound}
        </div>
        <div className="text-xs text-text-muted mt-0.5">of 5</div>
      </div>

      <div className={`text-center ${playerIndex === 1 ? 'opacity-100' : 'opacity-70'}`}>
        <div className="text-xs text-text-secondary mb-1">
          {playerIndex === 1 ? 'You' : players[1]?.name || 'Player 2'}
        </div>
        <div className="font-heading text-4xl md:text-5xl font-bold text-text-secondary leading-none">
          {scores[1]}
        </div>
      </div>
    </div>
  )
}
