# `@maritime/validation`

Shared DTO validation primitives and startup environment variable validation built on `class-validator` and `class-transformer`.

## Features

- `validateEnv(schema, rawEnv)`: Validates environment variables at startup and throws `EnvValidationError` with clear field-level error messages without leaking secret values.
- `ApiEnvSchema`, `DbEnvSchema`, `FrontendPublicEnvSchema`: Strict startup environment contracts separating backend database URLs from frontend public variables.
- `PaginationQueryDto`: Reusable pagination DTO primitive.
