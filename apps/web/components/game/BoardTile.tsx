'use client';

import clsx from 'clsx';
import type { Property } from '@hybridmonopoly/shared-types';

type Props = {
  property?: Property;
  players: string[];
  onBuy: () => void;
};

const colorMap: Record<string, string> = {
  brown: 'bg-amber-800',
  lightblue: 'bg-sky-300',
  pink: 'bg-pink-400',
  orange: 'bg-orange-400',
  red: 'bg-red-500',
  yellow: 'bg-yellow-300',
  green: 'bg-emerald-500',
  darkblue: 'bg-blue-800',
};

export default function BoardTile({ property, players, onBuy }: Props) {
  if (!property) return <div className="bg-slate-900" />;
  const colorClass =
    property.colorGroup && colorMap[property.colorGroup] ? colorMap[property.colorGroup] : 'bg-slate-500';

  return (
    <div className="flex h-full w-full flex-col justify-between border border-slate-800 bg-slate-900/80 p-1 text-[10px] shadow-inner">
      <div className={clsx('h-2 w-full rounded-sm', colorClass)} />
      <div className="flex-1 text-center font-semibold leading-tight text-slate-100">{property.name}</div>
      <div className="text-center text-xs text-slate-300">${property.basePrice ?? '-'}</div>
      <div className="mt-1 flex flex-wrap justify-center gap-1">
        {players.map((p) => (
          <span key={p} className="rounded-full bg-indigo-500 px-2 py-0.5 text-[9px] font-bold text-white">
            {p.slice(0, 3)}
          </span>
        ))}
      </div>
      <button
        onClick={onBuy}
        className="mt-1 rounded bg-slate-800 py-0.5 text-[9px] font-semibold text-slate-100 hover:bg-slate-700"
      >
        Buy
      </button>
    </div>
  );
}
