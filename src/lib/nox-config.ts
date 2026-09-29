import hoodieFront from "@/assets/hoodie-front.png";
import hoodieBack from "@/assets/hoodie-back.png";
import overshirtFront from "@/assets/overshirt-front.png";
import overshirtBack from "@/assets/overshirt-back.png";
import varsityFront from "@/assets/varsity-front.png";
import varsityBack from "@/assets/varsity-back.png";
import windbreakerFront from "@/assets/windbreaker-front.png";
import windbreakerBack from "@/assets/windbreaker-back.png";
import designMinimal from "@/assets/design-minimal.png";
import designSenior from "@/assets/design-senior.png";
import designCollege from "@/assets/design-college.png";
import designMedical from "@/assets/design-medical.png";
import designStreet from "@/assets/design-street.png";
import designVintage from "@/assets/design-vintage.png";

export type GarmentKey = string;

export const GARMENTS: { key: GarmentKey; front: string; back: string }[] = [
  { key: "Hoodie", front: hoodieFront, back: hoodieBack },
  { key: "Overshirt", front: overshirtFront, back: overshirtBack },
  { key: "Varsity Jacket", front: varsityFront, back: varsityBack },
  { key: "Windbreaker", front: windbreakerFront, back: windbreakerBack },
];

export const FITS = ["Oversized Fit", "Classic Fit", "Boxy Fit", "V-Neck"] as const;
export const CLOSURES = ["No Zip", "Half Zip", "Full Zip"] as const;
export const POCKETS = ["Kangaroo Pocket", "No Pocket"] as const;
export const HOODS = ["Hooded", "No Hood"] as const;
export const PLACEMENTS = ["Front", "Back", "Sleeve"] as const;
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export type ColorOption = { name: string; hex: string; lightInk: boolean };

export const COLORS: ColorOption[] = [
  { name: "Black", hex: "#141414", lightInk: true },
  { name: "Navy", hex: "#1e2a44", lightInk: true },
  { name: "Grey", hex: "#8d8f92", lightInk: true },
  { name: "Charcoal", hex: "#3a3b3d", lightInk: true },
  { name: "Burgundy", hex: "#5b1f2b", lightInk: true },
  { name: "Cream", hex: "#e7ddc9", lightInk: false },
];

export type DesignCategory = string;

export type DesignOption = {
  id: string;
  name: string;
  category: DesignCategory;
  image: string;
  /** Built-in line-art prints get re-inked to match the colorway. */
  inkable?: boolean;
};

export const DESIGNS: DesignOption[] = [
  { id: "minimal-nox", name: "NOX Mark", category: "Minimal", image: designMinimal, inkable: true },
  { id: "senior-2026", name: "Semi Senior 2026", category: "Senior", image: designSenior, inkable: true },
  { id: "college-26", name: "NOX University 26", category: "College", image: designCollege, inkable: true },
  { id: "medical-doctor", name: "Future Doctor", category: "Medical", image: designMedical, inkable: true },
  { id: "street-graffiti", name: "Street Graffiti", category: "Street", image: designStreet, inkable: true },
  { id: "vintage-athletic", name: "NOX Athletic", category: "Vintage", image: designVintage, inkable: true },
];

export const DESIGN_CATEGORIES: string[] = [
  "Minimal",
  "Senior",
  "College",
  "Medical",
  "Street",
  "Vintage",
];

export type Build = {
  hoodie_type: GarmentKey;
  fit: string;
  closure: string;
  pocket: string;
  hood: string;
  color: string;
  design: string;
  design_category: DesignCategory;
  placement: (typeof PLACEMENTS)[number];
  size: string;
  /** Hex picked by the customer when color === "Custom". */
  custom_color?: string;
};

export const DEFAULT_BUILD: Build = {
  hoodie_type: "Hoodie",
  fit: "Oversized Fit",
  closure: "No Zip",
  pocket: "Kangaroo Pocket",
  hood: "Hooded",
  color: "Black",
  design: "NOX Mark",
  design_category: "Minimal",
  placement: "Front",
  size: "L",
};

export const CUSTOM_COLOR = "Custom";
