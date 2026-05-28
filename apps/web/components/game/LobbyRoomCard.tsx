'use client'

import React from 'react'
import type { Room } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

interface LobbyRoomCardProps {
  room: Room
  onJoin: () => void
}

export function LobbyRoomCard({ room, onJoin }: LobbyRoomCardProps) {
  const isFull = room.players.length >= room.max_players

  return (
    <div className="flex items-center gap-4 p-4 bg-surface rounded-lg border border-border hover:border-primary transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex-1 min-w-0">
        <div className="font-semibold truncate">{room.name}</div>
        <div className="text-sm text-text-secondary mt-0.5">
          {room.players.length}/{room.max_players} players
        </div>
      </div>

      <Badge variant={room.status === 'waiting' ? 'success' : 'warning'}>
        {room.status === 'waiting' ? 'Waiting' : 'Playing'}
      </Badge>

      <Button
        variant="secondary"
        size="sm"
        onClick={onJoin}
        disabled={isFull}
      >
        {isFull ? 'Full' : 'Join'}
      </Button>
    </div>
  )
}
