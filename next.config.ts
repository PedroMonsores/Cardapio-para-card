import type { NextConfig } from "next";

// Fotos públicas do Supabase Storage (bucket "fotos").
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const fotosDoSupabase = supabaseUrl
  ? [new URL("/storage/v1/object/public/fotos/**", supabaseUrl)]
  : [];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: fotosDoSupabase,
    formats: ["image/avif", "image/webp"],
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
