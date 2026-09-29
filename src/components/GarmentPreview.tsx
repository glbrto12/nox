import { CUSTOM_COLOR, type Build } from "@/lib/nox-config";
import { STATIC_CATALOG, isLightHex, type Catalog } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type Props = {
  build: Build;
  view: "front" | "back";
  catalog?: Catalog;
  className?: string;
};

const PLACEMENT_BOX: Record<string, string> = {
  Front: "left-[41%] top-[30%] w-[18%]",
  Back: "left-[30%] top-[33%] w-[40%]",
  Sleeve: "left-[9%] top-[52%] w-[13%]",
};

export function GarmentPreview({ build, view, catalog = STATIC_CATALOG, className }: Props) {
  const garment = catalog.garments.find((g) => g.key === build.hoodie_type) ?? catalog.garments[0]!;
  const src = view === "front" ? garment.front : garment.back;
  const custom = build.color === CUSTOM_COLOR && build.custom_color;
  const color = custom
    ? { hex: build.custom_color!, lightInk: !isLightHex(build.custom_color!) }
    : (catalog.colors.find((c) => c.name === build.color) ?? catalog.colors[0]!);
  const design = catalog.designs.find((d) => d.name === build.design);

  const showDesign =
    design &&
    ((build.placement === "Front" && view === "front") ||
      (build.placement === "Back" && view === "back") ||
      build.placement === "Sleeve");

  const box = PLACEMENT_BOX[build.placement] ?? PLACEMENT_BOX["Front"]!;
  const hasZip = /zip/i.test(build.closure) && !/no zip/i.test(build.closure) && view === "front";
  const fullZip = /full/i.test(build.closure);

  const mask = {
    WebkitMaskImage: `url(${src})`,
    maskImage: `url(${src})`,
    WebkitMaskSize: "contain",
    maskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
  } as const;

  return (
    <div
      className={cn("relative aspect-square w-full select-none", className)}
      style={{ isolation: "isolate" }}
    >
      <div className="absolute inset-0" style={{ ...mask, backgroundColor: color.hex }} />
      <img
        src={src}
        alt={`${build.color} ${build.hoodie_type} ${view} view`}
        width={1024}
        height={1024}
        className="absolute inset-0 h-full w-full object-contain mix-blend-multiply"
      />
      <img
        src={src}
        alt=""
        aria-hidden
        width={1024}
        height={1024}
        className="absolute inset-0 h-full w-full object-contain opacity-25 mix-blend-screen"
      />
      {hasZip && (
        <div
          className="absolute left-1/2 top-[26%] w-[3px] -translate-x-1/2 rounded-full bg-silver/70"
          style={{ height: fullZip ? "56%" : "14%" }}
        />
      )}
      {showDesign && design && (
        <img
          src={design.image}
          alt={design.name}
          loading="lazy"
          width={1024}
          height={1024}
          className={cn("absolute object-contain", box)}
          style={{
            filter: design.inkable && color.lightInk ? "invert(1) brightness(1.6)" : "none",
            opacity: 0.92,
          }}
        />
      )}
    </div>
  );
}
