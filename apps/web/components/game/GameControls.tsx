'use client';

import type { GameState } from '@hybridmonopoly/shared-types';

type Props = {
  state: GameState | null;
  onRollDice: () => void;
  onEndTurn: () => void;
};

export default function GameControls({ state, onRollDice, onEndTurn }: Props) {
  const turn = state?.game.turnNumber ?? 0;
  const status = state?.game.status ?? 'waiting';
  const lastEvent = state?.lastEvent;

  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="col-span-2 flex flex-col items-center justify-center rounded-2xl bg-slate-800/70 p-6 shadow-inner ring-1 ring-slate-700">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-3xl shadow">
            🎲
          </div>
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-3xl shadow">
            🎲
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            onClick={onRollDice}
            className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow ring-1 ring-indigo-400/60 hover:bg-indigo-500"
          >
            Roll dice
          </button>
          <button
            onClick={onEndTurn}
            className="rounded-full bg-slate-700 px-4 py-2 text-sm font-semibold text-white shadow ring-1 ring-slate-600 hover:bg-slate-600"
          >
            End turn
          </button>
        </div>
      </div>

      <div className="col-span-1 space-y-3 rounded-2xl bg-slate-800/70 p-3 ring-1 ring-slate-700">
        <div className="text-sm text-slate-300">Turn</div>
        <div className="text-3xl font-bold">{turn}</div>
        <div className="text-xs uppercase tracking-wide text-slate-400">Status: {status}</div>
        <div className="rounded-xl bg-slate-900/80 p-2 text-xs text-slate-200">
          <div className="font-semibold">Last event</div>
          {lastEvent ? (
            <>
              <div className="text-slate-400">{lastEvent.type}</div>
              <pre className="mt-1 whitespace-pre-wrap text-slate-300">
                {JSON.stringify(lastEvent.payload, null, 2)}
              </pre>
            </>
          ) : (
            <div className="text-slate-500">No events yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
