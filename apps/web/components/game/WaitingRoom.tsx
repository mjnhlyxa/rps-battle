'use client'

import React, { useState } from 'react'
import type { Room } from '@/types'
import { Button } from '@/components/ui/Button'

interface WaitingRoomProps {
  room: Room
  playerId: string
  onLeave: () => void
}

export function WaitingRoom({ room, onLeave }: WaitingRoomProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const url = `${window.location.origin}/${room.room_id}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const player1 = room.players[0]
  const player2 = room.players[1]
  const waitingFor = room.players.length < 2

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={onLeave} className="text-text-secondary hover:text-text-primary transition-colors">
            ←
          </button>
          <span className="font-mono text-text-secondary">Room: {room.room_id}</span>
        </div>

        {/* Room Code */}
        <div className="text-center mb-6">
          <div className="text-xs text-text-secondary uppercase tracking-widest mb-2">Your Room Code</div>
          <div className="font-mono text-5xl md:text-6xl font-bold text-primary tracking-widest">
            {room.room_id}
          </div>
        </div>

        {/* Copy Button */}
        <div className="flex justify-center mb-10">
          <Button variant="secondary" size="md" onClick={handleCopy}>
            {copied ? '✓ Copied!' : '📋 Copy Invite Link'}
          </Button>
        </div>

        {/* Players */}
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-4 bg-surface rounded-lg border border-border">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary">
              {player1?.name?.[0]?.toUpperCase() || 'P'}
            </div>
            <div>
              <div className="font-semibold">{player1?.name || 'Player 1'}</div>
              <div className="text-xs text-text-secondary">You</div>
            </div>
            <div className="ml-auto w-3 h-3 rounded-full bg-success" />
          </div>

          <div className="flex items-center gap-3 p-4 bg-surface rounded-lg border border-border border-dashed">
            <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center text-text-muted text-lg">
              ?
            </div>
            <div>
              <div className="font-semibold text-text-muted">
                {waitingFor ? (
                  <span className="flex items-center gap-1">
                    Waiting
                    <span className="flex gap-0.5 ml-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-pulse-dot" />
                      <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-pulse-dot" style={{ animationDelay: '0.2s' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-pulse-dot" style={{ animationDelay: '0.4s' }} />
                    </span>
                  </span>
                ) : (
                  player2?.name || 'Player 2'
                )}
              </div>
              <div className="text-xs text-text-secondary">Opponent</div>
            </div>
            {waitingFor && <div className="ml-auto w-3 h-3 rounded-full bg-error" />}
          </div>
        </div>

        {/* Leave */}
        <div className="flex justify-center mt-8">
          <Button variant="ghost" size="sm" onClick={onLeave}>
            Leave Room
          </Button>
        </div>
      </div>
    </div>
  )
}
