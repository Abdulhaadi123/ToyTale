import type { NextConfig } from "next";

/**
 * Conservative security headers. No Content-Security-Policy on purpose: the app
 * relies on a small inline boot script and Next's own inline runtime, and a
 * hand-rolled CSP would be easy to get subtly wrong. Add one with nonces when
 * you connect a payment provider.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // The site uses no camera and no location, so those stay denied (an injected script can't use them either). The
  // microphone is allowed for the shop's own pages only: Tally listens through the browser's speech recognition, and
  // with `microphone=()` Chrome refuses it before it can even ask the shopper ("blocked", whatever they allow in the
  // address bar). The browser still asks the shopper each time, and no other site or frame gets the microphone.
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
];

/**
 * Product photos uploaded in the admin live on this shop's Cloudinary account (or, on the paid plan, in this project's
 * Firebase Storage bucket). Only those addresses may be optimised by the image service (while developing against the
 * Firebase emulator, its local address too). The cloud name is the last part of CLOUDINARY_URL. These settings are read when
 * the site is built, so add CLOUDINARY_URL in Vercel and then redeploy.
 */
const cloudinaryCloud =
  /@([A-Za-z0-9_-]+)\s*["']?\s*$/.exec(process.env.CLOUDINARY_URL ?? "")?.[1] || process.env.CLOUDINARY_CLOUD_NAME?.trim() || undefined;
const bucket = process.env.FIREBASE_STORAGE_BUCKET?.trim();
const storageEmulator = process.env.FIREBASE_STORAGE_EMULATOR_HOST?.trim();
const [emulatorHost, emulatorPort] = storageEmulator ? storageEmulator.split(":") : [];
const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  ...(cloudinaryCloud ? [{ protocol: "https" as const, hostname: "res.cloudinary.com", pathname: `/${cloudinaryCloud}/image/upload/**` }] : []),
  ...(bucket
    ? [
        { protocol: "https" as const, hostname: "firebasestorage.googleapis.com", pathname: `/v0/b/${bucket}/o/**` },
        { protocol: "https" as const, hostname: "storage.googleapis.com", pathname: `/${bucket}/**` },
      ]
    : []),
  ...(emulatorHost ? [{ protocol: "http" as const, hostname: emulatorHost, port: emulatorPort ?? "", pathname: "/v0/b/**" }] : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Real image optimisation: responsive AVIF/WebP instead of shipping the
    // 500–650 KB studio JPGs to every phone. (Vercel runs its own optimiser.)
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 480, 640, 828, 1080, 1280, 1600, 1920],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns,
    // the Firebase emulator runs on this machine; real deployments never set it
    ...(emulatorHost ? { dangerouslyAllowLocalIP: true } : {}),
  },
  // Old addresses keep working: the shop moved from /toys to /shop and /product, and "Our story" became the About page.
  async redirects() {
    return [
      { source: "/our-story", destination: "/about", permanent: true },
      // the storybook pages were removed; their old addresses go to the home page and About page
      { source: "/story", destination: "/about", permanent: true },
      { source: "/characters", destination: "/", permanent: true },
      { source: "/world", destination: "/", permanent: true },
      { source: "/gallery", destination: "/", permanent: true },
      { source: "/stories", destination: "/", permanent: true },
      { source: "/stories/:slug", destination: "/", permanent: true },
      { source: "/toys", destination: "/shop", permanent: true },
      { source: "/toys/:slug", destination: "/product/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Product photos keep their filenames, so cache for a day and revalidate
        // in the background instead of marking them immutable.
        source: "/images/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
