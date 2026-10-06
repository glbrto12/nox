import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  STATIC_CATALOG,
  fetchCatalogRows,
  signPaths,
  type CatalogKind,
  type CatalogRow,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";

const TABS: { kind: CatalogKind; label: string }[] = [
  { kind: "design", label: "Designs" },
  { kind: "garment", label: "Cuts / styles" },
  { kind: "color", label: "Colors" },
  { kind: "fit", label: "Fits" },
  { kind: "closure", label: "Closures" },
  { kind: "pocket", label: "Pockets" },
  { kind: "hood", label: "Hoods" },
  { kind: "size", label: "Sizes" },
  { kind: "category", label: "Design categories" },
];

async function upload(file: File) {
  const ext = file.name.split(".").pop() ?? "png";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("catalog").upload(path, file, {
    contentType: file.type,
  });
  if (error) throw error;
  return path;
}

export function CatalogManager() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<CatalogKind>("design");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [hex, setHex] = useState("#6b4f3a");
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [tintable, setTintable] = useState(true);
  const [formKey, setFormKey] = useState(0);

  const rows = useQuery({
    queryKey: ["catalog-admin"],
    queryFn: async () => {
      const r = await fetchCatalogRows(true);
      const urls = await signPaths(r.flatMap((x) => [x.image_url ?? "", x.back_image_url ?? ""]));
      return { rows: r, urls };
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["catalog-admin"] });
    qc.invalidateQueries({ queryKey: ["catalog"] });
  };

  const add = useMutation({
    mutationFn: async () => {
      const n = name.trim();
      if (!n) throw new Error("Add a name first.");
      const needsImage = tab === "design" || tab === "garment";
      if (needsImage && !front) throw new Error("Upload an image first.");
      const image_url = front ? await upload(front) : null;
      const back_image_url = back ? await upload(back) : null;
      const { error } = await supabase.from("catalog_items").insert({
        kind: tab,
        name: n,
        category:
          tab === "design"
            ? category || STATIC_CATALOG.categories[0] || null
            : tab === "garment" && tintable
              ? "tintable"
              : null,
        hex: tab === "color" ? hex : null,
        image_url,
        back_image_url,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Added to the builder.");
      setName("");
      setFront(null);
      setBack(null);
      setTintable(true);
      setFormKey((k) => k + 1);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggle = useMutation({
    mutationFn: async (r: CatalogRow) => {
      const { error } = await supabase
        .from("catalog_items")
        .update({ active: !r.active })
        .eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: async (r: CatalogRow) => {
      const paths = [r.image_url, r.back_image_url].filter(Boolean) as string[];
      if (paths.length) await supabase.storage.from("catalog").remove(paths);
      const { error } = await supabase.from("catalog_items").delete().eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const list = (rows.data?.rows ?? []).filter((r) => r.kind === tab && !r.name.startsWith("SYS_"));
  const urls = rows.data?.urls;
  const categories = [
    ...STATIC_CATALOG.categories,
    ...(rows.data?.rows ?? []).filter((r) => r.kind === "category" && !r.name.startsWith("SYS_")).map((r) => r.name),
  ];

  return (
    <section className="nox-panel space-y-5 p-5">
      <div>
        <h2 className="text-lg">Builder settings</h2>
        <p className="text-xs text-muted-foreground">
          Add your own designs, cuts, colors and options. They appear in the builder instantly, next
          to the built-in ones.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.kind}
            type="button"
            onClick={() => setTab(t.kind)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              tab === t.kind
                ? "bg-primary text-primary-foreground"
                : "bg-surface-2 text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 rounded-md border border-border bg-surface-2 p-3">
        <div className="flex-1">
          <p className="text-sm font-medium">Show this menu on website</p>
          <p className="text-xs text-muted-foreground">
            If disabled, the entire {TABS.find((t) => t.kind === tab)?.label} section will be hidden
            from customers.
          </p>
        </div>
        <button
          onClick={async () => {
            const row = rows.data?.rows.find((r) => r.kind === tab && r.name === "HIDE_ALL");
            if (row) {
              await supabase.from("catalog_items").delete().eq("id", row.id);
            } else {
              await supabase
                .from("catalog_items")
                .insert({ kind: tab, name: "HIDE_ALL", active: true });
            }
            refresh();
          }}
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
            !rows.data?.rows.find((r) => r.kind === tab && r.name === "HIDE_ALL")
              ? "bg-primary"
              : "bg-muted",
          )}
        >
          <span
            className={cn(
              "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out",
              !rows.data?.rows.find((r) => r.kind === tab && r.name === "HIDE_ALL")
                ? "translate-x-4"
                : "translate-x-0",
            )}
          />
        </button>
      </div>

      <div key={formKey} className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cat-name">Name</Label>
          <Input
            id="cat-name"
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            className="bg-surface-2"
          />
        </div>
        {tab === "design" && (
          <div className="space-y-2">
            <Label htmlFor="cat-category">Category</Label>
            <select
              id="cat-category"
              value={category || categories[0]}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-surface-2 px-3 text-sm"
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        )}
        {tab === "color" && (
          <div className="space-y-2">
            <Label htmlFor="cat-hex">Color</Label>
            <input
              id="cat-hex"
              type="color"
              value={hex}
              onChange={(e) => setHex(e.target.value)}
              className="h-9 w-20 cursor-pointer rounded-md border border-input bg-surface-2"
            />
          </div>
        )}
        {(tab === "design" ||
          tab === "garment" ||
          tab === "fit" ||
          tab === "closure" ||
          tab === "pocket" ||
          tab === "hood") && (
          <div className="space-y-2">
            <Label htmlFor="cat-front">
              {tab === "design"
                ? "Design image (transparent PNG)"
                : tab === "garment"
                  ? "Front image (transparent PNG)"
                  : "Option image (optional)"}
            </Label>
            <Input
              id="cat-front"
              type="file"
              accept="image/*"
              onChange={(e) => setFront(e.target.files?.[0] ?? null)}
              className="bg-surface-2"
            />
          </div>
        )}
        {tab === "garment" && (
          <div className="space-y-2">
            <Label htmlFor="cat-back">Back image (optional)</Label>
            <Input
              id="cat-back"
              type="file"
              accept="image/*"
              onChange={(e) => setBack(e.target.files?.[0] ?? null)}
              className="bg-surface-2"
            />
          </div>
        )}
        {tab === "garment" && (
          <div className="space-y-2 sm:col-span-2 mt-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={tintable}
                onChange={(e) => setTintable(e.target.checked)}
                className="size-4"
              />
              <span>Enable color tinting for this garment (تلوين الموديل)</span>
            </label>
            <p className="text-xs text-muted-foreground leading-relaxed">
              If checked, use a light grey garment image and the app will tint it to match the
              chosen color.
              <br />
              If unchecked, the original image will be used as-is without any coloring (useful for
              pre-colored images).
            </p>
          </div>
        )}
        <div className="sm:col-span-2">
          <Button onClick={() => add.mutate()} disabled={add.isPending}>
            {add.isPending && <Loader2 className="animate-spin" />}
            Add
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {list.length === 0 && (
          <p className="text-xs text-muted-foreground">Nothing added here yet.</p>
        )}
        {list.map((r) => (
          <div
            key={r.id}
            className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 p-2"
          >
            {r.image_url ? (
              <img
                src={urls?.get(r.image_url)}
                alt={r.name}
                className="size-12 rounded bg-silver/30 object-contain"
              />
            ) : r.hex ? (
              <span
                className="size-10 rounded-full border border-border"
                style={{ backgroundColor: r.hex }}
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{r.name}</p>
              {r.category && <p className="text-xs text-muted-foreground">{r.category}</p>}
            </div>
            <button
              type="button"
              onClick={() => toggle.mutate(r)}
              className="rounded-full border border-border px-3 py-1 text-xs"
            >
              {r.active ? "Visible" : "Hidden"}
            </button>
            <Button
              size="icon"
              variant="secondary"
              aria-label={`Delete ${r.name}`}
              onClick={() => confirm(`Delete "${r.name}"?`) && remove.mutate(r)}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
