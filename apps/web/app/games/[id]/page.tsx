'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import type { GameState } from '@hybridmonopoly/shared-types';
import GamePage from '../../../components/game/GamePage';
import { useGameSocket } from '../../../hooks/useGameSocket';
import { fetchGameState } from '../../../lib/api';

export default function GameRoute() {
  const params = useParams<{ id: string }>();
  const gameId = params?.id;
  const [initialState, setInitialState] = useState<GameState | null>(null);
  const [username, setUsername] = useState<string>('');
  const [input, setInput] = useState<string>('Player');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('hm.username');
      if (stored) {
        setUsername(stored);
        setInput(stored);
      }
    }
  }, []);

  const { gameState, sendRollDice, sendEndTurn, sendBuyProperty, sendChatMessage } =
    useGameSocket(gameId, username || undefined);

  useEffect(() => {
    if (!gameId) return;
    fetchGameState(gameId)
      .then((state) => setInitialState(state))
      .catch(() => setInitialState(null));
  }, [gameId]);

  const mergedState = useMemo(() => gameState ?? initialState, [gameState, initialState]);

  if (!gameId) return null;

  if (!username) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
        <form
          className="w-80 space-y-3 rounded-2xl bg-slate-900 p-4 shadow-xl ring-1 ring-slate-800"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = input.trim();
            if (!trimmed) return;
            setUsername(trimmed);
            if (typeof window !== 'undefined') {
              localStorage.setItem('hm.username', trimmed);
            }
          }}
        >
          <h1 className="text-lg font-bold">Enter your name</h1>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Your name"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold hover:bg-indigo-500"
          >
            Join game
          </button>
        </form>
      </div>
    );
  }

  return (
    <GamePage
      username={username}
      gameId={gameId}
      state={mergedState}
      onRollDice={sendRollDice}
      onEndTurn={sendEndTurn}
      onBuyProperty={sendBuyProperty}
      onSendChat={sendChatMessage}
    />
  );
}
