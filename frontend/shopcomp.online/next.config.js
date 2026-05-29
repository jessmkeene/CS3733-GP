/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // Enable static HTML export
  reactStrictMode: true,
  swcMinify: true,
  images: {
    unoptimized: true, // Required for static export
  },
  trailingSlash: true, // Better for S3
  // Disable features not compatible with static export
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
}

module.exports = nextConfig