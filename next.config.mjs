/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static files in out/, served by Cloudflare Pages. Response headers live in public/_headers.
  output: 'export',
};

export default nextConfig;
