import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { normalizeEmail } from '../../domain/email.js';

const emailError = { context: { userMessage: 'Ingresa un correo válido' } };
const passwordError = {
  context: { userMessage: 'La contraseña debe tener al menos 8 caracteres' },
};

const NormalizeEmail = () =>
  Transform(({ value }) => (typeof value === 'string' ? normalizeEmail(value) : value));

export class RegisterDto {
  @NormalizeEmail()
  @IsEmail({}, emailError)
  @MaxLength(254, emailError)
  email: string;

  @IsString(passwordError)
  @MinLength(8, passwordError)
  password: string;
}

export class LoginDto {
  @NormalizeEmail()
  @IsEmail({}, emailError)
  @MaxLength(254, emailError)
  email: string;

  @IsString()
  @MinLength(1)
  password: string;
}
