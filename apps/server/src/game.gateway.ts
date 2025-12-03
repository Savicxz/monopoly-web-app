import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { AppService } from './app.service';

@WebSocketGateway({ namespace: '/', cors: true })
export class GameGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly appService: AppService) {}

  @SubscribeMessage('game:join')
  handleJoin(
    @ConnectedSocket() socket: Socket,
    @MessageBody() payload: { gameId?: string; username?: string },
  ) {
    const gameId = payload?.gameId ?? 'demo-game';
    socket.join(`game:${gameId}`);
    const username = payload?.username?.trim() || `Player-${socket.id.slice(-4)}`;
    // Temporary log to debug joins
    // eslint-disable-next-line no-console
    console.log('game:join', { gameId, username, socketId: socket.id });
    const state = this.appService.joinPlayer(username);
    this.server.to(`game:${gameId}`).emit('game:state', state);
  }

  @SubscribeMessage('game:roll_dice')
  handleRoll(
    @ConnectedSocket() socket: Socket,
    @MessageBody() payload: { playerId: string; gameId?: string },
  ) {
    const gameId = payload?.gameId ?? 'demo-game';
    try {
      const { state, roll } = this.appService.rollForPlayer(payload.playerId);
      this.server.to(`game:${gameId}`).emit('game:state', state);
      socket.emit('game:event', { type: 'roll_dice', roll });
    } catch (error) {
      const code = (error as Error).message === 'not_current_turn' ? 'not_current_turn' : 'error';
      const message =
        code === 'not_current_turn' ? 'It is not your turn.' : 'Unable to roll dice right now.';
      socket.emit('game:error', { code, message });
    }
  }
}
