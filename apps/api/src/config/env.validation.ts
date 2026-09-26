import { plainToInstance, Transform } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, validateSync } from 'class-validator';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsEnum(Environment)
  @IsOptional()
  NODE_ENV: Environment = Environment.Development;

  @IsString()
  DATABASE_URL!: string;

  @IsString()
  JWT_SECRET!: string;

  @Transform(({ value }) => (value !== undefined ? parseInt(value as string, 10) : 4000))
  @IsNumber()
  @IsOptional()
  PORT = 4000;

  @IsString()
  @IsOptional()
  WEB_ORIGIN?: string;

  // Shared with the web app's /api/revalidate route (see apps/web/.env.example).
  @IsString()
  @IsOptional()
  REVALIDATE_SECRET?: string;
}

export function validate(config: Record<string, any>) {
  const validatedConfig = plainToInstance(
    EnvironmentVariables,
    config,
    { enableImplicitConversion: true },
  );
  const errors = validateSync(validatedConfig, { skipMissingProperties: false });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }

  // A guessable signing key lets anyone mint admin tokens, so refuse to boot with one.
  if (validatedConfig.NODE_ENV === Environment.Production) {
    const secret = validatedConfig.JWT_SECRET;
    if (secret.length < 32 || /change-this|replace|example|secret123/i.test(secret)) {
      throw new Error('JWT_SECRET must be a random value of at least 32 characters in production');
    }
  }
  return validatedConfig;
}
