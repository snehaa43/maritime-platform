import nextVitals from 'eslint-config-next/core-web-vitals';
import { createNextConfig } from '@maritime/config/eslint/nextjs';

export default createNextConfig(nextVitals, {
  tsconfigRootDir: import.meta.dirname,
});
