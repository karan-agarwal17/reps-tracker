import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/",
        destination: "/focus",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
