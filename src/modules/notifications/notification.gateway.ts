import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { OrderStatusEvent } from './interfaces/order-status-event.interface';

interface SocketAuthPayload {
  sub?: string;
  id?: string;
}

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
})
export class NotificationGateway {
  private readonly logger = new Logger(NotificationGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const token = this.extractToken(client);

    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<SocketAuthPayload>(token, {
        secret: this.configService.get<string>('JWT_SECRET', 'change-me-in-production'),
      });
      const userId = payload.sub ?? payload.id;

      if (!userId) {
        client.disconnect(true);
        return;
      }

      client.data.userId = userId;
      await client.join(this.userRoom(userId));
    } catch (error) {
      this.logger.warn(`Socket authentication failed: ${String(error)}`);
      client.disconnect(true);
    }
  }

  @SubscribeMessage('notifications.ping')
  handlePing(@ConnectedSocket() client: Socket, @MessageBody() payload: unknown): { ok: true; userId: string; payload: unknown } {
    return {
      ok: true,
      userId: String(client.data.userId),
      payload,
    };
  }

  emitOrderStatusChanged(event: OrderStatusEvent): void {
    this.server.to(this.userRoom(event.consumerId)).emit('order.status_changed', event);
  }

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;

    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    const authorization = client.handshake.headers.authorization;

    if (typeof authorization === 'string' && authorization.startsWith('Bearer ')) {
      return authorization.slice('Bearer '.length);
    }

    return null;
  }

  private userRoom(userId: string): string {
    return `user:${userId}`;
  }
}
