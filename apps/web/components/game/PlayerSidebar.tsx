'use client';

import type { GameState } from '@hybridmonopoly/shared-types';

type Props = {
  state: GameState | null;
};

export default function PlayerSidebar({ state }: Props) {
  return (
    <div className="space-y-4 rounded-3xl bg-slate-900/80 p-4 shadow-2xl ring-1 ring-slate-800">
      <h2 className="text-lg font-bold">Players</h2>
      <div className="space-y-2">
        {state?.players.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-xl bg-slate-800/70 px-3 py-2 text-sm"
          >
            <div>
              <div className="font-semibold">{p.username}</div>
              <div className="text-xs text-slate-400">${p.money}</div>
            </div>
            <div className="text-xs text-slate-300">Pos {p.position}</div>
          </div>
        )) ?? <p className="text-sm text-slate-400">Waiting for players…</p>}
      </div>

      <div className="space-y-2 rounded-xl bg-slate-800/60 p-3">
        <div className="text-sm font-semibold">Game settings</div>
        <div className="text-xs text-slate-400">Max players: {state?.players.length ?? '-'}</div>
        <div className="text-xs text-slate-400">Code: {state?.game.code ?? '---'}</div>
      </div>
    </div>
  );
}
