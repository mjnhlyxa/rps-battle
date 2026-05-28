export type Choice = 'rock' | 'paper' | 'scissors'

export type GameStatus = 'waiting' | 'playing' | 'finished'

export interface Player {
  id: string
  name: string
  joined_at?: string
}

export interface Room {
  _id?: string
  room_id: string
  name: string
  status: 'waiting' | 'playing' | 'finished'
  players: Player[]
  max_players: number
  game_id: string | null
  created_at?: string
}

export interface Round {
  round_number: number
  choices: [Choice | null, Choice | null]
  winner: number | null
  completed_at: string | null
}

export interface Game {
  _id?: string
  room_id: string
  players: [string, string]
  rounds: Round[]
  scores: [number, number]
  status: GameStatus
  result: { winner: number; reason: string } | null
  current_round: number
  round_locked_in: [boolean, boolean]
}

export type GameEvent =
  | { type: 'game_state'; game: Game }
  | { type: 'player_locked_in'; player_index: 0 | 1 }
  | { type: 'round_result'; round: number; choices: [Choice, Choice]; winner: number | null; scores: [number, number] }
  | { type: 'game_over'; winner: number; final_scores: [number, number]; reason: string }
  | { type: 'round_start'; round: number; timeout_seconds: number }
  | { type: 'player_joined'; player_id: string; player_name: string }
  | { type: 'player_left'; player_id: string }
  | { type: 'rematch_requested'; player_id: string }
  | { type: 'rematch_started'; new_game_id: string }
  | { type: 'heartbeat' }
  | { type: 'error'; code: string; message: string }
