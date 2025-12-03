'use client';

import type { GameState, Property } from '@hybridmonopoly/shared-types';
import BoardTile from './BoardTile';

type Props = {
  gameId: string;
  state: GameState | null;
  onBuyProperty: (propertyId: string) => void;
};

const GRID = 11;

function boardIndexToGrid(index: number) {
  const max = GRID - 1;
  if (index <= max) return { row: max, col: max - index };
  if (index <= max * 2) return { row: max - (index - max), col: 0 };
  if (index <= max * 3) return { row: 0, col: index - max * 2 };
  const offset = index - max * 3;
  return { row: offset, col: max };
}

export default function Board({ state, onBuyProperty }: Props) {
  const propertiesByIndex = new Map<number, Property>();
  state?.properties.forEach((p) => propertiesByIndex.set(p.boardIndex, p));

  const playersByPosition = new Map<number, string[]>();
  state?.players.forEach((p) => {
    const bucket = playersByPosition.get(p.position) ?? [];
    bucket.push(p.username);
    playersByPosition.set(p.position, bucket);
  });

  const cells: Array<number | null> = Array.from({ length: GRID * GRID }, () => null);
  propertiesByIndex.forEach((_prop, idx) => {
    const { row, col } = boardIndexToGrid(idx);
    cells[row * GRID + col] = idx;
  });

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-950">
      <div
        className="grid h-full w-full"
        style={{
          gridTemplateColumns: `repeat(${GRID}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${GRID}, minmax(0, 1fr))`,
        }}
      >
        {cells.map((boardIndex, i) => {
          if (boardIndex === null) return <div key={i} />;
          const property = propertiesByIndex.get(boardIndex);
          const players = playersByPosition.get(boardIndex) ?? [];
          return (
            <BoardTile
              key={boardIndex}
              property={property}
              players={players}
              onBuy={() => property && onBuyProperty(property.id)}
            />
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-10 flex flex-col items-center justify-center gap-4 rounded-2xl bg-slate-900/60 backdrop-blur">
        <div className="flex items-center gap-2 text-4xl font-black text-indigo-300 drop-shadow">
          🎲 Dice Area
        </div>
        <button className="pointer-events-auto rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-indigo-400/50 hover:bg-indigo-500">
          Roll Dice
        </button>
      </div>
    </div>
  );
}
