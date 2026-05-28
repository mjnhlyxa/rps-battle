'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { LobbyRoomCard } from '@/components/game/LobbyRoomCard'
import { getPlayerId, getPlayerName } from '@/lib/player'
import { api } from '@/lib/api'
import type { Room } from '@/types'

export default function HomePage() {
  const router = useRouter()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const playerId = getPlayerId()
  const playerName = getPlayerName()

  const fetchRooms = useCallback(async () => {
    try {
      const data = await api.listRooms()
      setRooms(data.rooms || [])
    } catch {
      // Silently fail — lobby works without rooms
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRooms()
    const interval = setInterval(fetchRooms, 10000)
    return () => clearInterval(interval)
  }, [fetchRooms])

  const handleCreateRoom = async () => {
    setCreating(true)
    setError(null)
    try {
      const data = await api.createRoom(playerId, playerName)
      router.push(`/${data.room.room_id}`)
    } catch (e) {
      setError('Failed to create room. Please try again.')
      setCreating(false)
    }
  }

  const handleJoinRoom = (room: Room) => {
    router.push(`/${room.room_id}`)
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="font-heading text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          rps-battle
        </div>
        <button
          className="text-sm text-text-secondary hover:text-text-primary transition-colors"
          onClick={() => alert('Rock Paper Scissors: Choose Rock, Paper, or Scissors. Best of 5 rounds wins!')}
        >
          How to Play
        </button>
      </header>

      {/* Hero */}
      <div className="text-center px-6 py-12 md:py-16">
        <h1 className="font-heading text-4xl md:text-5xl font-bold mb-3">
          ROCK PAPER SCISSORS
        </h1>
        <p className="text-text-secondary text-lg mb-8">
          Play instantly online — no signup required
        </p>
        <Button
          variant="primary"
          size="xl"
          loading={creating}
          onClick={handleCreateRoom}
        >
          + Create Room
        </Button>

        {error && (
          <div className="mt-4 text-error text-sm">{error}</div>
        )}
      </div>

      {/* Room List */}
      <div className="flex-1 px-6 pb-8">
        <div className="max-w-lg mx-auto">
          <h2 className="font-heading text-sm font-semibold text-text-secondary uppercase tracking-widest mb-4 pb-2 border-b border-border">
            Open Rooms
          </h2>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-surface rounded-lg animate-pulse" />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <div className="text-4xl mb-3">🎮</div>
              <p>No open rooms. Be the first to create one!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rooms.map((room) => (
                <LobbyRoomCard
                  key={room.room_id}
                  room={room}
                  onJoin={() => handleJoinRoom(room)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
