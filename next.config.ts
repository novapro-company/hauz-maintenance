import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  // Old page addresses from earlier versions now open the matching folder.
  async redirects() {
    return [
      { source: "/v3", destination: "/", permanent: false },
      { source: "/properties", destination: "/?f=properties", permanent: false },
      { source: "/properties/:id", destination: "/?f=property&pid=:id", permanent: false },
      { source: "/contractors", destination: "/?f=contractors", permanent: false },
      { source: "/tasks/:id", destination: "/?task=:id", permanent: false },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "25mb" },
  },
};

export default nextConfig;
