'use client';

import { useEffect, useMemo, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { GameState } from '@hybridmonopoly/shared-types';

const DEFAULT_API_URL =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000`
    : 'http://192.168.100.167:4000';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;

export function useGameSocket(gameId?: string, username?: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);

  useEffect(() => {
    if (!gameId || !username) return;
    const s = io(API_URL, { transports: ['websocket', 'polling'] });
    setSocket(s);

    s.on('connect', () => {
      s.emit('game:join', { gameId, username });
    });
    s.on('game:state', (state: GameState) => setGameState(state));

    return () => {
      s.disconnect();
    };
  }, [gameId, username]);

  const myPlayerId = useMemo(() => {
    if (!gameState || !username) return null;
    return gameState.players.find((p) => p.username === username)?.id ?? null;
  }, [gameState, username]);

  const actions = useMemo(
    () => ({
      sendRollDice: () => {
        if (socket && myPlayerId) {
          socket.emit('game:roll_dice', { gameId, playerId: myPlayerId });
        }
      },
      sendEndTurn: () => {
        if (socket) {
          socket.emit('game:end_turn', { gameId });
        }
      },
      sendBuyProperty: (propertyId: string) => {
        if (socket && myPlayerId) {
          socket.emit('game:buy_property', { gameId, propertyId, playerId: myPlayerId });
        }
      },
      sendChatMessage: (message: string) => socket?.emit('chat:message', { gameId, message }),
    }),
    [socket, gameId, myPlayerId],
  );

  return { gameState, ...actions };
}
