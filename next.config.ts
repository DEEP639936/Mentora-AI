import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  output: 'standalone',
  // CORS headers for all API routes — allows access from any device/browser
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization, X-Requested-With' },
          { key: 'Access-Control-Max-Age', value: '86400' },
        ],
      },
    ];
  },
  // Exclude server-only native modules from bundling
  serverExternalPackages: ['sharp', 'cpu-features', 'pdf-parse', 'mammoth'],
  // Allow cross-origin requests from the platform's preview domain
  allowedDevOrigins: [
    '.space-z.ai',
    'localhost',
  ],
};

export default nextConfig;
