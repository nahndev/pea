import type { NextConfig } from 'next';
import { join } from 'node:path';
import { z } from 'zod';

const { API_URL, BUILD_TARGET } = z
  .object({
    API_URL: z.url().refine((value) => new URL(value).pathname === '/', 'API_URL must be the api origin without a path'),
    BUILD_TARGET: z.enum(['desktop']).optional(),
  })
  .parse(process.env);

/** Read from source like `@tomato/ui`, so dev picks up changes without rebuilding `dist` */
const SOURCE_PACKAGES = { '@tomato/constants': '../../packages/constants/src/index.ts' };

/** Its own folder: the desktop build has another `API_URL` written in it */
const DESKTOP_CONFIG: NextConfig = {
  output: 'standalone',
  distDir: '.next-desktop',
  outputFileTracingRoot: join(import.meta.dirname, '../..'),
  // Its upgrade prompt gets no input under turbo and blocks the build
  experimental: { agentUpgrade: false },
};

const nextConfig: NextConfig = {
  ...(BUILD_TARGET === 'desktop' && DESKTOP_CONFIG),
  transpilePackages: ['@tomato/ui', ...Object.keys(SOURCE_PACKAGES)],
  turbopack: { resolveAlias: SOURCE_PACKAGES },
  allowedDevOrigins: ['127.0.0.1'],
  rewrites: async () => [{ source: '/rest/:path*', destination: `${API_URL}/rest/:path*` }],
};

export default nextConfig;
