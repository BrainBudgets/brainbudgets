/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@brainbudgets/ui", "@brainbudgets/api", "@brainbudgets/types"],
};

module.exports = nextConfig;