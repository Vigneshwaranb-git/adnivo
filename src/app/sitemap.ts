import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const paths = ["", "/products", "/motion", "/design", "/how-it-works", "/use-cases", "/pricing", "/faq", "/about", "/contact", "/privacy", "/terms", "/refunds"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((p) => ({ url: `${base}${p}` }));
}
