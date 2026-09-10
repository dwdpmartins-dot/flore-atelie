/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
    ],
    // Vercel's Image Optimization has a monthly quota, billed per plan --
    // exceeding it returns a 402 (OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED)
    // for any image whose cached variant isn't already warm, which is
    // exactly what broke several catalog photos in production. The ateliê
    // doesn't want to spend on Vercel for this right now, so instead of
    // relying on their optimizer (and re-fighting this same outage on
    // every future image -- gallery photos, hero images, anything new),
    // every image on the site is served as-is: catalog photos are already
    // pre-compressed once at upload time (see ProductGrid.tsx's own
    // `unoptimized` prop, now redundant but harmless with this global
    // setting), and local /public assets are already reasonably sized
    // (under ~400KB each). This trades per-device resizing/WebP conversion
    // for a guarantee that no image ever 402s again, regardless of Vercel
    // plan or usage.
    unoptimized: true,
  },
};

export default nextConfig;
