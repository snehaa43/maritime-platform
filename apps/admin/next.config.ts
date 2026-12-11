import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: process.env.VERCEL ? '/admin' : undefined,
  transpilePackages: ['@maritime/ui', '@maritime/contracts', '@maritime/validation'],
};

export default nextConfig;
