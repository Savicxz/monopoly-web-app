import type { GameEvent, GameState } from '@hybridmonopoly/shared-types';

export type RollResult = {
  die1: number;
  die2: number;
  total: number;
  isDouble: boolean;
};

export class GameEngine {
  constructor(
    private readonly boardSize = 40,
    private readonly random: () => number = Math.random,
  ) {}

  rollDice(): RollResult {
    const die1 = this.rollDie();
    const die2 = this.rollDie();
    return { die1, die2, total: die1 + die2, isDouble: die1 === die2 };
  }

  movePlayer(state: GameState, playerId: string, steps: number): GameState {
    const next = this.cloneState(state);
    const player = next.players.find((p) => p.id === playerId);
    if (!player) {
      return state;
    }

    const normalizedSteps = steps % this.boardSize;
    const newPosition = (player.position + normalizedSteps + this.boardSize) % this.boardSize;
    player.position = newPosition;
    return next;
  }

  resolveTile(state: GameState, _playerId: string): GameState {
    // TODO: implement rent/tax/chance/community chest/jail logic using property definitions.
    return state;
  }

  endTurn(state: GameState): GameState {
    const next = this.cloneState(state);
    const activePlayers = [...next.players]
      .filter((p) => !p.isBankrupt)
      .sort((a, b) => a.orderIndex - b.orderIndex);

    if (activePlayers.length === 0) {
      next.game.currentTurnPlayerId = null;
      return next;
    }

    const currentId = next.game.currentTurnPlayerId;
    if (currentId === null) {
      next.game.currentTurnPlayerId = activePlayers[0].id;
      return next;
    }

    const currentIndex = activePlayers.findIndex((p) => p.id === currentId);
    const nextIndex = (currentIndex + 1) % activePlayers.length;

    next.game.currentTurnPlayerId = activePlayers[nextIndex].id;
    return next;
  }

  private rollDie(): number {
    return Math.floor(this.random() * 6) + 1;
  }

  private cloneState(state: GameState): GameState {
    return {
      game: { ...state.game },
      players: state.players.map((p) => ({ ...p })),
      properties: state.properties.map((p) => ({ ...p })),
      ownerships: state.ownerships.map((o) => ({ ...o })),
      lastEvent: state.lastEvent ? this.cloneEvent(state.lastEvent) : null,
    };
  }

  private cloneEvent(event: GameEvent): GameEvent {
    return {
      ...event,
      payload: { ...event.payload },
    };
  }
}
