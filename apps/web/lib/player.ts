import { v4 as uuidv4 } from 'uuid'

export function getPlayerId(): string {
  if (typeof window === 'undefined') return ''
  const stored = localStorage.getItem('rps_battle_player_id')
  if (stored) return stored
  const newId = uuidv4()
  localStorage.setItem('rps_battle_player_id', newId)
  return newId
}

export function getPlayerName(): string {
  if (typeof window === 'undefined') return 'Anonymous'
  return localStorage.getItem('rps_battle_player_name') || 'Anonymous'
}

export function setPlayerName(name: string) {
  localStorage.setItem('rps_battle_player_name', name)
}
