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
  const garment = catalog.garments.find((g) => g.key === build.hoodie_type) ?? catalog.garments[0];
  if (!garment) {
    return (
      <div
        className={cn(
          "relative aspect-square w-full select-none flex items-center justify-center bg-surface-2 rounded-lg border border-border border-dashed",
          className,
        )}
      >
        <p className="text-muted-foreground text-sm">No garment selected</p>
      </div>
    );
  }
  const src = view === "front" ? garment.front : garment.back;
  const hex = garment.tintable
    ? build.color === "Custom"
      ? build.custom_color
      : catalog.colors.find((c) => c.name === build.color)?.hex
    : null;

  return (
    <div className={cn("relative aspect-square w-full select-none", className)}>
      <img
        src={src}
        alt={`${build.hoodie_type} ${view} view`}
        width={1024}
        height={1024}
        className="absolute inset-0 h-full w-full object-contain"
      />
      {hex && (
        <div
          className="absolute inset-0 h-full w-full mix-blend-multiply transition-colors duration-300"
          style={{
            backgroundColor: hex,
            maskImage: `url(${src})`,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            maskPosition: "center",
            WebkitMaskImage: `url(${src})`,
            WebkitMaskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
          }}
        />
      )}
    </div>
  );
}
