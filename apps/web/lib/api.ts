import type { GameState } from '@hybridmonopoly/shared-types';

const DEFAULT_API_URL =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000`
    : 'http://192.168.100.167:4001';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;

export async function fetchGameState(gameId: string): Promise<GameState> {
  const res = await fetch(`${API_URL}/games/${gameId}`);
  if (!res.ok) throw new Error('Failed to fetch game state');
  return res.json();
}
