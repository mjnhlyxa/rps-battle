const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function fetchJson(url: string, options?: RequestInit) {
  const res = await fetch(`${API_URL}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Request failed')
  return data
}

export const api = {
  createRoom: (playerId: string, playerName: string) =>
    fetchJson('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ player_id: playerId, player_name: playerName }),
    }),

  listRooms: () => fetchJson('/api/rooms'),

  getRoom: (roomId: string) => fetchJson(`/api/rooms/${roomId}`),

  joinRoom: (roomId: string, playerId: string, playerName: string) =>
    fetchJson(`/api/rooms/${roomId}/join`, {
      method: 'POST',
      body: JSON.stringify({ player_id: playerId, player_name: playerName }),
    }),

  leaveRoom: (roomId: string, playerId: string) =>
    fetchJson(`/api/rooms/${roomId}/leave?player_id=${playerId}`, { method: 'DELETE' }),

  getGame: (gameId: string) => fetchJson(`/api/games/${gameId}`),

  submitChoice: (gameId: string, playerId: string, choice: string) =>
    fetchJson(`/api/games/${gameId}/choice`, {
      method: 'POST',
      body: JSON.stringify({ player_id: playerId, choice }),
    }),

  requestRematch: (gameId: string, playerId: string) =>
    fetchJson(`/api/games/${gameId}/rematch`, {
      method: 'POST',
      body: JSON.stringify({ player_id: playerId }),
    }),
}
