import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  CLOSURES,
  COLORS,
  DESIGNS,
  DESIGN_CATEGORIES,
  FITS,
  GARMENTS,
  HOODS,
  POCKETS,
  SIZES,
  type ColorOption,
  type DesignOption,
} from "@/lib/nox-config";

export type CatalogKind =
  | "garment"
  | "design"
  | "color"
  | "fit"
  | "closure"
  | "size"
  | "category"
  | "pocket"
  | "hood"
  | "whatsapp_number";

export type CatalogRow = {
  id: string;
  kind: CatalogKind;
  name: string;
  category: string | null;
  hex: string | null;
  image_url: string | null;
  back_image_url: string | null;
  active: boolean;
  created_at: string;
};

export type CatalogOption = { name: string; image: string | null };

export type Catalog = {
  garments: { key: string; front: string; back: string; tintable: boolean }[];
  designs: DesignOption[];
  colors: ColorOption[];
  fits: CatalogOption[];
  closures: CatalogOption[];
  pockets: CatalogOption[];
  hoods: CatalogOption[];
  sizes: string[];
  categories: string[];
  whatsappNumber: string;
};

export const STATIC_CATALOG: Catalog = {
  garments: GARMENTS.map((g) => ({ ...g, tintable: g.tintable ?? true })),
  designs: DESIGNS,
  colors: COLORS,
  fits: FITS.map((name) => ({ name, image: null })),
  closures: CLOSURES.map((name) => ({ name, image: null })),
  pockets: POCKETS.map((name) => ({ name, image: null })),
  hoods: HOODS.map((name) => ({ name, image: null })),
  sizes: [...SIZES],
  categories: [...DESIGN_CATEGORIES],
  whatsappNumber: "201000000000",
};

export function isLightHex(hex: string) {
  const h = hex.replace("#", "");
  const n = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h,
    16,
  );
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}

export async function signPaths(paths: string[]) {
  const map = new Map<string, string>();
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return map;
  const { data } = await supabase.storage
    .from("catalog")
    .createSignedUrls(unique, 60 * 60 * 24 * 7);
  data?.forEach((d) => d.signedUrl && d.path && map.set(d.path, d.signedUrl));
  return map;
}

export async function fetchCatalogRows(all = false): Promise<CatalogRow[]> {
  let q = supabase.from("catalog_items").select("*").order("created_at");
  if (!all) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as CatalogRow[];
}

export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: async (): Promise<Catalog> => {
      const rows = await fetchCatalogRows();
      const urls = await signPaths(
        rows.flatMap((r) => [r.image_url ?? "", r.back_image_url ?? ""]),
      );
      const u = (p: string | null) => (p ? (urls.get(p) ?? "") : "");
      const of = (k: CatalogKind) => rows.filter((r) => r.kind === k && r.name !== "HIDE_ALL" && !r.name.startsWith("SYS_"));
      const isHidden = (k: CatalogKind) => rows.some((r) => r.kind === k && r.name === "HIDE_ALL");

      return {
        garments: isHidden("garment")
          ? []
          : [
              ...STATIC_CATALOG.garments,
              ...of("garment").map((r) => ({
                key: r.name,
                front: u(r.image_url),
                back: u(r.back_image_url) || u(r.image_url),
                tintable: r.category === "tintable",
              })),
            ],
        designs: isHidden("design")
          ? []
          : [
              ...STATIC_CATALOG.designs,
              ...of("design").map((r) => ({
                id: r.id,
                name: r.name,
                category: (r.category ?? "Minimal") as DesignOption["category"],
                image: u(r.image_url),
              })),
            ],
        colors: isHidden("color")
          ? []
          : [
              ...STATIC_CATALOG.colors,
              ...of("color").map((r) => ({
                name: r.name,
                hex: r.hex ?? "#000000",
                lightInk: !isLightHex(r.hex ?? "#000000"),
              })),
            ],
        fits: isHidden("fit")
          ? []
          : [
              ...STATIC_CATALOG.fits,
              ...of("fit").map((r) => ({ name: r.name, image: u(r.image_url) || null })),
            ],
        closures: isHidden("closure")
          ? []
          : [
              ...STATIC_CATALOG.closures,
              ...of("closure").map((r) => ({ name: r.name, image: u(r.image_url) || null })),
            ],
        pockets: isHidden("pocket")
          ? []
          : [
              ...STATIC_CATALOG.pockets,
              ...of("pocket").map((r) => ({ name: r.name, image: u(r.image_url) || null })),
            ],
        hoods: isHidden("hood")
          ? []
          : [
              ...STATIC_CATALOG.hoods,
              ...of("hood").map((r) => ({ name: r.name, image: u(r.image_url) || null })),
            ],
        sizes: isHidden("size") ? [] : [...STATIC_CATALOG.sizes, ...of("size").map((r) => r.name)],
        categories: [...STATIC_CATALOG.categories, ...of("category").map((r) => r.name)],
        whatsappNumber: rows.find(r => r.name === "SYS_WHATSAPP")?.hex ?? STATIC_CATALOG.whatsappNumber,
      };
    },
    staleTime: 60_000,
  });
}
