import { type Build } from "@/lib/nox-config";
import { STATIC_CATALOG, type Catalog } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type Props = {
  build: Build;
  view: "front" | "back";
  catalog?: Catalog;
  className?: string;
};

export function GarmentPreview({ build, view, catalog = STATIC_CATALOG, className }: Props) {
  const garment = catalog.garments.find((g) => g.key === build.hoodie_type) ?? catalog.garments[0]!;
  const src = view === "front" ? garment.front : garment.back;

  return (
    <div
      className={cn("relative aspect-square w-full select-none", className)}
    >
      <img
        src={src}
        alt={`${build.hoodie_type} ${view} view`}
        width={1024}
        height={1024}
        className="absolute inset-0 h-full w-full object-contain"
      />
    </div>
  );
}
