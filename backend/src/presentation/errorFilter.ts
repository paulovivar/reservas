import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError, errorCatalog, type ErrorCode } from '../domain/errors.js';

/** Estado 4xx de errores HTTP ajenos al dominio (rutas, pipes, lectura del cuerpo). */
const clientErrorStatus = (error: unknown): number | undefined => {
  if (error instanceof HttpException) {
    return error.getStatus() < 500 ? error.getStatus() : undefined;
  }
  const { expose, statusCode } = (error ?? {}) as { expose?: unknown; statusCode?: unknown };
  return expose === true && typeof statusCode === 'number' && statusCode < 500
    ? statusCode
    : undefined;
};

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const send = (status: number, code: ErrorCode, message: string) =>
      response.status(status).json({ code, message });

    if (error instanceof DomainError) {
      send(errorCatalog[error.code].status, error.code, error.message);
      return;
    }
    const status = clientErrorStatus(error);
    if (status !== undefined) {
      send(status, 'VALIDATION_ERROR', errorCatalog.VALIDATION_ERROR.message);
      return;
    }
    this.logger.error(error instanceof Error ? error.stack : error);
    send(500, 'INTERNAL_ERROR', errorCatalog.INTERNAL_ERROR.message);
  }
}
