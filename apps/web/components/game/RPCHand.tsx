'use client'

import React from 'react'
import type { Choice } from '@/types'

const HAND_EMOJI: Record<Choice, string> = {
  rock: '✊',
  paper: '✋',
  scissors: '✌',
}

const HAND_COLOR: Record<Choice, string> = {
  rock: 'border-rock bg-rock/10',
  paper: 'border-paper bg-paper/10',
  scissors: 'border-scissors bg-scissors/10',
}

interface RPCHandProps {
  choice: Choice
  selected?: boolean
  winner?: boolean
  loser?: boolean
  draw?: boolean
  disabled?: boolean
  lockedIn?: boolean
  onClick?: () => void
}

export function RPCHand({
  choice,
  selected,
  winner,
  loser,
  draw,
  disabled,
  lockedIn,
  onClick,
}: RPCHandProps) {
  const colorClass = HAND_COLOR[choice]

  return (
    <button
      className={`
        flex flex-col items-center gap-2 transition-all duration-200
        ${disabled ? 'pointer-events-none' : 'hover:scale-105 active:scale-95'}
        ${selected ? 'scale-105' : ''}
      `}
      onClick={onClick}
      disabled={disabled}
    >
      <div
        className={`
          w-20 h-20 md:w-24 md:h-24 rounded-xl border-3 flex items-center justify-center text-4xl md:text-5xl
          transition-all duration-200
          ${colorClass}
          ${selected || lockedIn ? 'border-primary shadow-[0_0_24px_rgba(255,107,53,0.5)]' : 'border-border'}
          ${winner ? 'border-success shadow-[0_0_20px_rgba(74,222,128,0.4)] scale-110 animate-bounce-in' : ''}
          ${loser ? 'opacity-50 scale-95' : ''}
          ${draw ? 'border-draw shadow-[0_0_20px_rgba(251,191,36,0.3)]' : ''}
          ${disabled && !selected && !winner && !loser ? 'opacity-40' : ''}
        `}
      >
        {HAND_EMOJI[choice]}
      </div>
      <span className={`text-xs font-semibold ${selected || lockedIn ? 'text-primary' : 'text-text-secondary'}`}>
        {lockedIn ? 'Locked In!' : choice.charAt(0).toUpperCase() + choice.slice(1)}
      </span>
    </button>
  )
}
