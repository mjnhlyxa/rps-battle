'use client'

import React from 'react'
import type { Choice } from '@/types'
import { RPCHand } from './RPCHand'

interface GameBoardProps {
  disabled?: boolean
  lockedIn?: boolean
  currentChoice: Choice | null
  onChoice: (choice: Choice) => void
}

export function GameBoard({ disabled, lockedIn, currentChoice, onChoice }: GameBoardProps) {
  const choices: Choice[] = ['rock', 'paper', 'scissors']

  return (
    <div className="flex justify-center gap-4 md:gap-6 flex-wrap">
      {choices.map((choice) => (
        <RPCHand
          key={choice}
          choice={choice}
          selected={currentChoice === choice}
          lockedIn={lockedIn && currentChoice === choice}
          disabled={disabled || lockedIn}
          onClick={() => onChoice(choice)}
        />
      ))}
    </div>
  )
}
