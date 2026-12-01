import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { LogIn } from '../../application/logIn.js';
import type { User, UserRepository } from '../../application/ports/auth.js';
import { SESSION_COOKIE } from '../../application/ports/session.js';
import { RegisterUser } from '../../application/registerUser.js';
import { DomainError } from '../../domain/errors.js';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { CurrentUserId } from './currentUser.decorator.js';
import { SessionGuard } from './session.guard.js';
import { USER_REPOSITORY } from './tokens.js';

/** Cambia el identificador de sesión para evitar la fijación de sesiones. */
const startSession = (request: Request, userId: string): Promise<void> =>
  new Promise((resolve, reject) => {
    request.session.regenerate((error) => {
      if (error) return reject(error);
      request.session.userId = userId;
      request.session.save((saveError) => (saveError ? reject(saveError) : resolve()));
    });
  });

const endSession = (request: Request): Promise<void> =>
  new Promise((resolve, reject) => {
    request.session.destroy((error) => (error ? reject(error) : resolve()));
  });

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUser,
    private readonly logIn: LogIn,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() request: Request): Promise<User> {
    const user = await this.registerUser.execute(dto.email, dto.password);
    await startSession(request, user.id);
    return user;
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Req() request: Request): Promise<User> {
    const user = await this.logIn.execute(dto.email, dto.password);
    await startSession(request, user.id);
    return user;
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await endSession(request);
    response.clearCookie(SESSION_COOKIE);
  }

  @Get('me')
  @UseGuards(SessionGuard)
  async me(@CurrentUserId() userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw new DomainError('UNAUTHENTICATED');
    return user;
  }
}
