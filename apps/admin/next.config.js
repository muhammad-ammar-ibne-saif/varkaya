const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
// Pictures that come with the shop, such as the logo
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const isDev = process.env.NODE_ENV !== "production";

// Next.js puts small inline scripts in every page, so inline code has to stay allowed.
// Scripts, requests and frames from any other site are blocked.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https: ${API_URL} ${SITE_URL}${isDev ? " http://localhost:*" : ""}`,
  `media-src 'self' https: ${API_URL}`,
  // The service worker fetches the font files itself, so they count as requests.
  `connect-src 'self' ${API_URL} https://fonts.googleapis.com https://fonts.gstatic.com${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Only the Docker images need a self-contained build
  ...(process.env.BUILD_STANDALONE && { output: "standalone", outputFileTracingRoot: require("path").join(__dirname, "../..") }),
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
    ];
  },
};
