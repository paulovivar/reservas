import { Global, Module } from '@nestjs/common';
import { CLOCK } from '../application/ports/clock.js';
import { systemClock } from './systemClock.js';

@Global()
@Module({ providers: [{ provide: CLOCK, useValue: systemClock }], exports: [CLOCK] })
export class ClockModule {}
