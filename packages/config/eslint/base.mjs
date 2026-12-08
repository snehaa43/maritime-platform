import js from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Shared ESLint flat configuration for TypeScript packages and Node services.
 * Enforces strict TypeScript rules without disabling checks.
 */
export function createBaseConfig({ tsconfigRootDir, extraIgnores = [] } = {}) {
  return tseslint.config(
    {
      ignores: [
        'dist/**',
        'build/**',
        'coverage/**',
        'node_modules/**',
        '.next/**',
        'src/generated/**',
        ...extraIgnores,
      ],
    },
    js.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked.map((cfg) => ({
      ...cfg,
      files: ['**/*.ts', '**/*.tsx'],
    })),
    {
      languageOptions: {
        globals: {
          ...globals.node,
        },
      },
    },
    {
      files: ['**/*.ts', '**/*.tsx'],
      languageOptions: {
        parserOptions: {
          projectService: true,
          ...(tsconfigRootDir ? { tsconfigRootDir } : {}),
        },
      },
      rules: {
        '@typescript-eslint/no-unused-vars': [
          'error',
          { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
        ],
        '@typescript-eslint/consistent-type-imports': [
          'error',
          { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
        ],
        '@typescript-eslint/no-floating-promises': 'error',
        '@typescript-eslint/no-misused-promises': 'error',
      },
    },
    eslintPluginPrettierRecommended,
  );
}

export default createBaseConfig;
