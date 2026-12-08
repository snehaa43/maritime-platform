import 'reflect-metadata';
import { type ClassConstructor, plainToInstance } from 'class-transformer';
import { type ValidationError, validateSync } from 'class-validator';

/**
 * Error thrown when startup or configuration environment validation fails.
 * Never includes raw secret values in its message.
 */
export class EnvValidationError extends Error {
  public readonly issues: string[];

  constructor(issues: string[]) {
    super(`Environment validation failed:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`);
    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

function collectConstraintMessages(errors: ValidationError[], parentPath = ''): string[] {
  const messages: string[] = [];

  for (const error of errors) {
    const path = parentPath ? `${parentPath}.${error.property}` : error.property;

    if (error.constraints) {
      for (const constraintMsg of Object.values(error.constraints)) {
        messages.push(`${path}: ${constraintMsg}`);
      }
    }

    if (error.children && error.children.length > 0) {
      messages.push(...collectConstraintMessages(error.children, path));
    }
  }

  return messages;
}

/**
 * Validates raw environment variables against a class-validator DTO class.
 * Throws EnvValidationError with clear per-variable messages on failure.
 */
export function validateEnv<T extends object>(
  schema: ClassConstructor<T>,
  rawEnv: Record<string, unknown> = process.env,
): T {
  const instance = plainToInstance(schema, rawEnv, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });

  const errors = validateSync(instance, {
    skipMissingProperties: false,
    forbidUnknownValues: false,
    validationError: {
      target: false,
      value: false,
    },
  });

  if (errors.length > 0) {
    throw new EnvValidationError(collectConstraintMessages(errors));
  }

  return instance;
}
