import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type {} from 'express-session';
import { DomainError } from '../../domain/errors.js';

declare module 'express-session' {
  interface SessionData {
    userId: string;
  }
}

@Injectable()
export class SessionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (!request.session.userId) throw new DomainError('UNAUTHENTICATED');
    return true;
  }
}
