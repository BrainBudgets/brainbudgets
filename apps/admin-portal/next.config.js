/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@mental-health/ui", "@mental-health/api", "@mental-health/types"],
};

module.exports = nextConfig;