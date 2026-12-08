import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@maritime/ui', '@maritime/contracts', '@maritime/validation'],
};

export default nextConfig;
