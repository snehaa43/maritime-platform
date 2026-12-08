import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import tseslint from 'typescript-eslint';

/**
 * Shared ESLint helper for Next.js applications.
 * Pass the Next.js flat config array (e.g. from eslint-config-next/core-web-vitals).
 */
export function createNextConfig(nextConfigs, { tsconfigRootDir } = {}) {
  return tseslint.config(
    {
      ignores: ['.next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts'],
    },
    ...nextConfigs,
    ...tseslint.configs.recommendedTypeChecked.map((cfg) => ({
      ...cfg,
      files: ['**/*.ts', '**/*.tsx'],
    })),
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
      },
    },
    eslintPluginPrettierRecommended,
  );
}

export default createNextConfig;
