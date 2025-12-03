'use client';

import type { GameState } from '@hybridmonopoly/shared-types';
import Board from './Board';
import PlayerSidebar from './PlayerSidebar';
import ChatPanel from './ChatPanel';
import GameControls from './GameControls';

type Props = {
  username: string;
  gameId: string;
  state: GameState | null;
  onRollDice: () => void;
  onEndTurn: () => void;
  onBuyProperty: (propertyId: string) => void;
  onSendChat: (message: string) => void;
};

export default function GamePage({
  username,
  gameId,
  state,
  onRollDice,
  onEndTurn,
  onBuyProperty,
  onSendChat,
}: Props) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/80 px-6 py-3 text-sm text-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="font-semibold">HybridMonopoly · Game {gameId}</div>
          <div className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-indigo-200">
            You: {username}
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl gap-4 px-4 py-6">
        <div className="w-72 shrink-0">
          <ChatPanel onSend={onSendChat} />
        </div>

        <div className="flex flex-1 flex-col gap-4">
          <div className="rounded-3xl bg-slate-900/80 p-4 shadow-2xl ring-1 ring-slate-800">
            <Board gameId={gameId} state={state} onBuyProperty={onBuyProperty} />
          </div>
          <div className="rounded-3xl bg-slate-900/80 p-4 shadow-2xl ring-1 ring-slate-800">
            <GameControls state={state} onRollDice={onRollDice} onEndTurn={onEndTurn} />
          </div>
        </div>

        <div className="w-72 shrink-0">
          <PlayerSidebar state={state} />
        </div>
      </div>
    </div>
  );
}
