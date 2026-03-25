import { UserDto } from './dto';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        email: string;
        role: string;
        status: string;
        impersonatedBy?: number;
      };
      io?: import('socket.io').Server;
    }
  }
}

export {};
