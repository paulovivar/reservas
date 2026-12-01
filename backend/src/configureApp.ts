import { ValidationPipe, type INestApplication, type ValidationError } from '@nestjs/common';
import { DomainError } from './domain/errors.js';
import { SessionMiddleware } from './infrastructure/session.js';
import { ErrorFilter } from './presentation/errorFilter.js';

/** Los DTO declaran `context: { userMessage }` cuando tienen un mensaje propio. */
const toDomainError = (errors: ValidationError[]): DomainError => {
  const contexts = errors.flatMap((error) => Object.values(error.contexts ?? {}));
  return new DomainError(
    'VALIDATION_ERROR',
    contexts.find((context) => context?.userMessage)?.userMessage,
  );
};

export const configureApp = (app: INestApplication): void => {
  app.setGlobalPrefix('api');
  app.use(app.get(SessionMiddleware).handler);
  app.useGlobalFilters(new ErrorFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: toDomainError,
    }),
  );
  app.enableShutdownHooks();
};
