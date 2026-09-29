import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Maximize2, RotateCcw, Check, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";

import { GarmentPreview } from "@/components/GarmentPreview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { STATIC_CATALOG, useCatalog } from "@/lib/catalog";
import {
  CUSTOM_COLOR,
  DEFAULT_BUILD,
  HOODS,
  PLACEMENTS,
  POCKETS,
  type Build,
  type DesignCategory,
} from "@/lib/nox-config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NOX — Build Your Hoodie" },
      {
        name: "description",
        content:
          "Design your own NOX hoodie: pick the silhouette, fit, colorway, print and size, then request your piece.",
      },
      { property: "og:title", content: "NOX — Build Your Hoodie" },
      {
        property: "og:description",
        content:
          "A premium hoodie design assistant. Choose your silhouette, colorway and print, and see it live.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Builder,
});

function OptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="nox-eyebrow">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              value === o
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface-2 text-muted-foreground hover:text-foreground",
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function ImageOptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { name: T; image: string | null }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="nox-eyebrow">{label}</p>
      <div className="flex flex-wrap gap-3">
        {options.map((o) => (
          <button
            key={o.name}
            type="button"
            onClick={() => onChange(o.name)}
            className="flex flex-col items-center gap-1.5"
          >
            {o.image ? (
              <img
                src={o.image}
                alt={o.name}
                className={cn(
                  "size-14 rounded-lg border-2 bg-surface-2 object-contain p-1 transition-all",
                  value === o.name ? "border-primary shadow-sm" : "border-border hover:border-silver/40"
                )}
              />
            ) : (
              <div
                className={cn(
                  "flex size-14 items-center justify-center rounded-lg border-2 bg-surface-2 p-1 text-[10px] text-muted-foreground transition-all",
                  value === o.name ? "border-primary shadow-sm text-primary" : "border-border hover:border-silver/40"
                )}
              >
                {o.name}
              </div>
            )}
            <span
              className={cn(
                "text-[11px]",
                value === o.name ? "text-foreground font-medium" : "text-muted-foreground"
              )}
            >
              {o.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Builder() {
  const [customer, setCustomer] = useState<{ id: string; name: string } | null>(null);
  const [gateOpen, setGateOpen] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const [build, setBuild] = useState<Build>(DEFAULT_BUILD);
  const [view, setView] = useState<"front" | "back">("front");
  const [category, setCategory] = useState<DesignCategory>("Minimal");
  const [zoom, setZoom] = useState(false);
  const [submitting, setSubmitting] = useState<null | "save" | "order">(null);
  const [done, setDone] = useState<null | "save" | "order">(null);

  const catalog = useCatalog().data ?? STATIC_CATALOG;
  const [notes, setNotes] = useState("");
  const [refFile, setRefFile] = useState<File | null>(null);

  const set = <K extends keyof Build>(key: K, value: Build[K]) =>
    setBuild((b) => ({ ...b, [key]: value }));

  const categoryDesigns = useMemo(
    () => catalog.designs.filter((d) => d.category === category),
    [category, catalog],
  );

  async function startDesigning() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error("Please enter your full name.");
      return;
    }
    setSaving(true);
    const id = crypto.randomUUID();
    
    try {
      const { error } = await supabase
        .from("customers")
        .insert({ id, name: trimmed, phone: phone.trim() || null });
        
      if (error) {
        setSaving(false);
        toast.error("We couldn't save your details. Please try again.");
        return;
      }
    } catch (e: any) {
      console.warn("Supabase not configured or request failed:", e.message);
      toast.error("Database not connected. Continuing in preview mode.");
    }
    
    setSaving(false);
    setCustomer({ id, name: trimmed });
    setGateOpen(false);
  }

  async function submit(kind: "save" | "order") {
    if (!customer) return;
    setSubmitting(kind);
    let reference_image_path: string | null = null;
    
    try {
      if (refFile) {
        if (refFile.size > 10 * 1024 * 1024) {
          setSubmitting(null);
          toast.error("The photo must be under 10 MB.");
          return;
        }
        const ext = refFile.name.split(".").pop() ?? "jpg";
        reference_image_path = `${customer.id}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage
          .from("references")
          .upload(reference_image_path, refFile, { contentType: refFile.type });
        if (up.error) {
          setSubmitting(null);
          toast.error("We couldn't upload your photo. Please try again.");
          return;
        }
      }
      const { error } = await supabase.from("design_requests").insert({
        id: crypto.randomUUID(),
        customer_id: customer.id,
        hoodie_type: build.hoodie_type,
        fit: build.fit,
        closure: build.closure,
        pocket: build.pocket,
        hood: build.hood,
        color: build.color,
        design: build.design,
        design_category: build.design_category,
        placement: build.placement,
        size: build.size,
        saved_only: kind === "save",
        custom_color: build.color === CUSTOM_COLOR ? (build.custom_color ?? null) : null,
        notes: notes.trim() || null,
        reference_image_path,
      });
      
      if (error) {
        setSubmitting(null);
        toast.error("Something went wrong. Please try again.");
        return;
      }
    } catch (e: any) {
      console.warn("Supabase not configured or request failed:", e.message);
      toast.error("Preview mode: Your request was simulated (no database connected).");
    }
    
    setSubmitting(null);
    setDone(kind);
    toast.success(
      kind === "save" ? "Design saved." : "Order request sent — we'll reach out shortly.",
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Customer gate */}
      <Dialog open={gateOpen && !customer}>
        <DialogContent
          className="max-w-md border-border bg-surface shadow-panel"
        >
          <div className="space-y-1 text-center">
            <p className="nox-eyebrow">NOX Atelier</p>
            <h2 className="text-3xl">Create Your NOX Hoodie</h2>
            <p className="pt-1 text-sm text-muted-foreground">
              Tell us who we're designing for, then start building your piece.
            </p>
          </div>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Alex Tan"
                className="bg-surface-2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone number (optional)</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={30}
                placeholder="+20 100 000 0000"
                className="bg-surface-2"
              />
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button onClick={startDesigning} disabled={saving} className="w-full">
              {saving && <Loader2 className="animate-spin" />}
              Start Designing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl leading-none tracking-[0.3em]">NOX</p>
            <p className="truncate text-xs text-muted-foreground">
              {customer ? `Designing for ${customer.name}` : "Hoodie design assistant"}
            </p>
          </div>
          <Link
            to="/auth"
            className="shrink-0 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <Lock className="mr-1 inline size-3" />
            Admin
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1.05fr_1fr]">
        {/* Stage */}
        <section className="lg:sticky lg:top-24 lg:self-start">
          <div className="nox-panel nox-stage overflow-hidden p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex rounded-full border border-border bg-surface-2 p-1">
                {(["front", "back"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors",
                      view === v
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="secondary"
                  onClick={() => setBuild(DEFAULT_BUILD)}
                  aria-label="Reset design"
                >
                  <RotateCcw />
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  onClick={() => setZoom(true)}
                  aria-label="Zoom preview"
                >
                  <Maximize2 />
                </Button>
              </div>
            </div>
            <GarmentPreview build={build} view={view} catalog={catalog} className="mt-2" />
            <div className="flex flex-wrap justify-center gap-2 pb-1">
              {[build.hoodie_type, build.fit, build.color, build.size].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-border px-3 py-1 text-[11px] text-muted-foreground"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Controls */}
        <section className="space-y-4">
          <div className="nox-panel space-y-5 p-5">
            <h2 className="text-xl">Silhouette</h2>
            <ImageOptionRow
              label="Style"
              options={catalog.garments.map((g) => ({ name: g.key, image: g.front }))}
              value={build.hoodie_type}
              onChange={(v) => set("hoodie_type", v)}
            />
            <ImageOptionRow
              label="Fit"
              options={catalog.fits}
              value={build.fit}
              onChange={(v) => set("fit", v)}
            />
            <ImageOptionRow
              label="Closure"
              options={catalog.closures}
              value={build.closure}
              onChange={(v) => set("closure", v)}
            />
            <ImageOptionRow
              label="Pocket"
              options={catalog.pockets}
              value={build.pocket}
              onChange={(v) => set("pocket", v)}
            />
            <ImageOptionRow
              label="Hood"
              options={catalog.hoods}
              value={build.hood}
              onChange={(v) => set("hood", v)}
            />
          </div>

          <div className="nox-panel space-y-4 p-5">
            <h2 className="text-xl">Colorway</h2>
            <div className="flex flex-wrap gap-3">
              {catalog.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => set("color", c.name)}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={cn(
                      "size-10 rounded-full border-2 transition-all",
                      build.color === c.name
                        ? "border-primary scale-105"
                        : "border-border",
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                  <span
                    className={cn(
                      "text-[11px]",
                      build.color === c.name ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {c.name}
                  </span>
                </button>
              ))}
              <label className="flex cursor-pointer flex-col items-center gap-1.5">
                <span
                  className={cn(
                    "relative size-10 overflow-hidden rounded-full border-2 transition-all",
                    build.color === CUSTOM_COLOR ? "border-primary scale-105" : "border-border",
                  )}
                  style={{
                    background:
                      build.custom_color ??
                      "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)",
                  }}
                >
                  <input
                    type="color"
                    aria-label="Pick a custom color"
                    value={build.custom_color ?? "#6b4f3a"}
                    onChange={(e) =>
                      setBuild((b) => ({ ...b, color: CUSTOM_COLOR, custom_color: e.target.value }))
                    }
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </span>
                <span
                  className={cn(
                    "text-[11px]",
                    build.color === CUSTOM_COLOR ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  Custom
                </span>
              </label>
            </div>
          </div>

          <div className="nox-panel space-y-4 p-5">
            <h2 className="text-xl">Design library</h2>
            <div className="flex flex-wrap gap-2">
              {catalog.categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    category === c
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface-2 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {categoryDesigns.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    set("design", d.name);
                    set("design_category", d.category);
                  }}
                  className={cn(
                    "rounded-lg border bg-surface-2 p-3 transition-colors",
                    build.design === d.name
                      ? "border-primary"
                      : "border-border hover:border-silver/40",
                  )}
                >
                  <img
                    src={d.image}
                    alt={d.name}
                    loading="lazy"
                    width={1024}
                    height={1024}
                    className={cn("aspect-square w-full object-contain", d.inkable && "invert")}
                  />
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {d.name}
                  </span>
                </button>
              ))}
            </div>
            <OptionRow
              label="Placement"
              options={PLACEMENTS}
              value={build.placement}
              onChange={(v) => set("placement", v)}
            />
          </div>

          <div className="nox-panel space-y-4 p-5">
            <h2 className="text-xl">Size</h2>
            <OptionRow
              label="Select size"
              options={catalog.sizes}
              value={build.size}
              onChange={(v) => set("size", v)}
            />
          </div>

          <div className="nox-panel space-y-4 p-5">
            <h2 className="text-xl">Your piece</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {[
                ["Style", build.hoodie_type],
                ["Fit", build.fit],
                ["Closure", build.closure],
                ["Pocket", build.pocket],
                ["Hood", build.hood],
                ["Color", build.color === CUSTOM_COLOR ? build.custom_color ?? "Custom" : build.color],
                ["Design", `${build.design} · ${build.design_category}`],
                ["Placement", build.placement],
                ["Size", build.size],
              ].map(([k, v]) => (
                <div key={k} className="flex min-w-0 flex-col">
                  <dt className="nox-eyebrow">{k}</dt>
                  <dd className="truncate text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <textarea
                id="notes"
                value={notes}
                maxLength={1000}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Names on the sleeve, print size, anything we should know…"
                className="min-h-20 w-full rounded-md border border-input bg-surface-2 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref">Reference photo (optional)</Label>
              <Input
                id="ref"
                type="file"
                accept="image/*"
                onChange={(e) => setRefFile(e.target.files?.[0] ?? null)}
                className="bg-surface-2"
              />
              <p className="text-xs text-muted-foreground">
                Have a hoodie you love? Upload a photo and we'll use it as a reference.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={submitting !== null}
                onClick={() => submit("save")}
              >
                {submitting === "save" ? <Loader2 className="animate-spin" /> : null}
                Save Design
              </Button>
              <Button
                className="flex-1"
                disabled={submitting !== null}
                onClick={() => submit("order")}
              >
                {submitting === "order" ? (
                  <Loader2 className="animate-spin" />
                ) : done === "order" ? (
                  <Check />
                ) : null}
                Request Order
              </Button>
            </div>
            {done && (
              <p className="text-xs text-muted-foreground">
                {done === "order"
                  ? "Your request is with the NOX team. They'll contact you to confirm details."
                  : "Saved. You can keep refining and request the order whenever you're ready."}
              </p>
            )}
          </div>
        </section>
      </main>

      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-w-3xl border-border bg-surface p-4">
          <GarmentPreview build={build} view={view} catalog={catalog} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
