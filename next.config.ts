import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: process.platform === "win32" ? undefined : "standalone", // Docker image; Windows lacks symlink rights
  poweredByHeader: false,
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] }, // mentor photo from R2/CDN
};

export default withNextIntl(nextConfig);
