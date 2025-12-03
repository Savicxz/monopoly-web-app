import { Injectable } from '@nestjs/common';
import type { GameEvent, GameState } from '@hybridmonopoly/shared-types';
import { GameEngine } from '@hybridmonopoly/game-logic';
import { randomUUID } from 'crypto';

@Injectable()
export class AppService {
  private readonly engine = new GameEngine();

  private state: GameState = this.createDemoState();

  getGameState(): GameState {
    return this.state;
  }

  joinPlayer(username: string) {
    const existing = this.state.players.find((p) => p.username === username);
    if (existing) {
      return this.state;
    }

    const newPlayerId = randomUUID();
    const orderIndex = this.state.players.length;
    const newPlayer = {
      id: newPlayerId,
      userId: `user-${newPlayerId}`,
      username,
      orderIndex,
      money: 1500,
      position: 0,
      isBankrupt: false,
      inJail: false,
      jailTurnsRemaining: 0,
    };

    this.state = {
      ...this.state,
      players: [...this.state.players, newPlayer],
      game: {
        ...this.state.game,
        currentTurnPlayerId:
          this.state.game.currentTurnPlayerId ?? newPlayerId,
        status: 'in_progress',
        turnNumber: this.state.game.turnNumber || 0,
      },
      lastEvent: {
        id: this.createId('join'),
        type: 'join_game',
        payload: { username },
        createdAt: new Date().toISOString(),
        playerInGameId: newPlayerId,
      },
    };

    return this.state;
  }

  rollForPlayer(playerId: string) {
    if (this.state.game.currentTurnPlayerId && this.state.game.currentTurnPlayerId !== playerId) {
      throw new Error('not_current_turn');
    }

    const roll = this.engine.rollDice();
    const moved = this.engine.movePlayer(this.state, playerId, roll.total);
    const advanced = this.engine.endTurn(moved);

    const event: GameEvent = {
      id: this.createId('roll'),
      type: 'roll_dice',
      payload: { roll },
      createdAt: new Date().toISOString(),
      playerInGameId: playerId,
    };

    const activePlayers = [...advanced.players].filter((p) => !p.isBankrupt).sort((a, b) => a.orderIndex - b.orderIndex);
    const nextIndex = activePlayers.findIndex((p) => p.id === advanced.game.currentTurnPlayerId);
    const shouldIncrementTurn = activePlayers.length > 0 && nextIndex === 0;

    this.state = {
      ...advanced,
      game: {
        ...advanced.game,
        turnNumber: shouldIncrementTurn ? (advanced.game.turnNumber || 0) + 1 : advanced.game.turnNumber,
      },
      lastEvent: event,
    };
    return { state: this.state, roll };
  }

  private createDemoState(): GameState {
    return {
      game: {
        id: 'demo-game',
        code: 'DEMO1',
        status: 'waiting',
        currentTurnPlayerId: null,
        turnNumber: 0,
      },
      players: [],
      properties: [],
      ownerships: [],
      lastEvent: null,
    };
  }

  private createId(prefix: string) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
