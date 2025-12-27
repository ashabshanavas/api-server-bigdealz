/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  // Note: API routes require serverless functions, so we can't use 'output: export'
  // For fully static, you can add this later and move API logic to build-time data fetching
  // output: 'export',
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    // Allow images from Supabase Storage
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'api.bigdealz.org',
      },
    ],
  },
  assetPrefix: process.env.NODE_ENV === "production" ? "/" : "",
  experimental: {
    esmExternals: false,
  },
}

module.exports = nextConfig
