import { createBaseConfig } from '@maritime/config/eslint/base';

export default createBaseConfig({
  tsconfigRootDir: import.meta.dirname,
  extraIgnores: ['prisma.config.ts', 'prisma/**'],
});
