const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const isDev = process.env.NODE_ENV !== "production";

// Next.js puts small inline scripts in every page, so inline code has to stay allowed.
// Scripts, requests and frames from any other site are blocked.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https: ${API_URL}`,
  `connect-src 'self' ${API_URL}${isDev ? " ws:" : ""}`,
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
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/account/orders", destination: "/account", permanent: false },
      { source: "/ai-try-on", destination: "/products?tryon=true", permanent: false },
      { source: "/our-story", destination: "/about", permanent: false },
      // Varkaya sells its own designs. These pages belonged to an earlier idea.
      { source: "/designers/:slug*", destination: "/about", permanent: false },
    ];
  },
};
