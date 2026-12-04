import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Compass share cards read their fonts from disk at request time.
  outputFileTracingIncludes: {
    "/api/compass/card": ["./src/lib/compass/fonts/**/*", "./src/lib/compass/art/**/*"],
    "/api/compass/og": ["./src/lib/compass/fonts/**/*", "./src/lib/compass/art/**/*"],
  },
  // The AI insurability survey is one static file, public/survey.html, served at /survey.
  // It is unlisted: not in the nav or the sitemap, and marked noindex here and in the file.
  async rewrites() {
    return [{ source: "/survey", destination: "/survey.html" }];
  },
  // Briefings (/for) are private pages for one organization each: never indexed.
  async headers() {
    return ["/survey", "/survey.html", "/for", "/for/:path*", "/api/for/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  async redirects() {
    return [
      {
        source: "/ai-exclusions",
        destination: "/the-problem",
        permanent: true,
      },
      {
        source: "/approach",
        destination: "/#process",
        permanent: false,
      },
      {
        source: "/team",
        destination: "/about#team",
        permanent: true,
      },
      {
        source: "/platform",
        destination: "/",
        permanent: false,
      },
      {
        source: "/platform/:path*",
        destination: "/",
        permanent: false,
      },
      {
        source: "/careers",
        destination: "/",
        permanent: false,
      },
      {
        source: "/blog",
        destination: "/",
        permanent: false,
      },
      {
        source: "/index.html",
        destination: "/",
        permanent: true,
      },
      {
        source: "/trust",
        destination: "/",
        permanent: true,
      },
      {
        source: "/use-cases",
        destination: "/",
        permanent: true,
      },
      {
        source: "/products",
        destination: "/",
        permanent: true,
      },
      {
        source: "/products/:path*",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
