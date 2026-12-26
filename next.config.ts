import type { NextConfig } from "next";

function pocketBaseRemotePattern():
  | {
      protocol: "http" | "https";
      hostname: string;
      port: string;
      pathname: string;
    }
  | null {
  const raw =
    process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim() ||
    process.env.POCKETBASE_URL?.trim();
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    const protocol = parsed.protocol === "http:" ? "http" : "https";
    return {
      protocol,
      hostname: parsed.hostname,
      port: parsed.port,
      pathname: "/api/files/**",
    };
  } catch {
    return null;
  }
}

function pocketBaseOrigin(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim() ||
    process.env.POCKETBASE_URL?.trim();
  if (!raw) return null;

  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

const configuredPocketBasePattern = pocketBaseRemotePattern();
const configuredPocketBaseOrigin = pocketBaseOrigin();

function buildContentSecurityPolicy(): string {
  const isDev = process.env.NODE_ENV === "development";
  const extraPocketBaseOrigin =
    configuredPocketBaseOrigin &&
    configuredPocketBaseOrigin !== "https://academia-international-db.pockethost.io"
      ? [configuredPocketBaseOrigin]
      : [];

  const imgSrc = [
    "'self'",
    "data:",
    "blob:",
    "https://academia-international-db.pockethost.io",
    "https://*.pockethost.io",
    "https://img.youtube.com",
    "https://i.ytimg.com",
    "https://images.unsplash.com",
    "https://lh3.googleusercontent.com",
    ...extraPocketBaseOrigin,
  ].join(" ");

  const frameSrc = [
    "'self'",
    "https://www.youtube.com",
    "https://www.youtube-nocookie.com",
    "https://www.facebook.com",
    "https://web.facebook.com",
    "https://www.google.com",
    "https://maps.google.com",
  ].join(" ");

  const connectSrc = [
    "'self'",
    "https://academia-international-db.pockethost.io",
    "https://*.pockethost.io",
    ...extraPocketBaseOrigin,
  ].join(" ");

  const mediaSrc = [
    "'self'",
    "blob:",
    "https://academia-international-db.pockethost.io",
    "https://*.pockethost.io",
    ...extraPocketBaseOrigin,
  ].join(" ");

  // Static/ISR pages (`revalidate = 300`) cannot use per-request nonces without
  // opting out of static/edge caching, so `'unsafe-inline'` is retained for
  // Next.js hydration scripts and Tailwind/runtime inline styles.
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc}`,
    "font-src 'self' data:",
    `frame-src ${frameSrc}`,
    `connect-src ${connectSrc}`,
    `media-src ${mediaSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(!isDev ? ["upgrade-insecure-requests"] : []),
  ];

  return directives.join("; ");
}

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            // Standard `<input type="file">` uses the OS picker rather than
            // browser WebRTC `getUserMedia`, so camera/mic/geo APIs stay closed.
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: buildContentSecurityPolicy(),
          },
        ],
      },
    ];
  },
  images: {
    // The default loader. A custom `loaderFile` previously rewrote bare
    // Unsplash photo ids into full URLs, but Next disables its own image
    // optimizer whenever `loader` is anything but `default`, so every local
    // photograph in /public was served raw. Components now pass full URLs
    // (see app/lib/unsplash.ts) and no query string of their own, so the
    // default loader can append `w`/`q` through /_next/image for both local
    // and remote images.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        port: "",
        pathname: "/photo-*",
      },
      {
        // The Stitch exports reference generated imagery on Google's CDN rather
        // than Unsplash. These are plain image URLs with no loader rewrite, so
        // next/image needs the host allowed to fetch them. Two prefixes are in
        // play: `/aida-public/*` for most cards, and bare `/aida/*` for the
        // courtyard photograph on /contact. remotePatterns matches on pathname
        // prefix, so both need listing or the unmatched one throws at runtime
        // while the build still passes.
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/aida-public/*",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/aida/*",
      },
      {
        // PocketHost file uploads for dynamic AIS collections (`ais_events`,
        // `ais_programs`, etc.).
        protocol: "https",
        hostname: "academia-international-db.pockethost.io",
        port: "",
        pathname: "/api/files/**",
      },
      {
        protocol: "https",
        hostname: "**.pockethost.io",
        port: "",
        pathname: "/api/files/**",
      },
      ...(configuredPocketBasePattern ? [configuredPocketBasePattern] : []),
      {
        // Automatic YouTube thumbnails for `ais_events` video cards.
        protocol: "https",
        hostname: "img.youtube.com",
        port: "",
        pathname: "/vi/**",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        port: "",
        pathname: "/vi/**",
      },
    ],
    // Next 16 defaults to [75]; the loader requests 75, so this is just explicit.
    qualities: [75],
  },
};

export default nextConfig;
