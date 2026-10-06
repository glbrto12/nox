import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, useEffect } from "react";
import { Maximize2, RotateCcw, Check, Loader2, Lock, Instagram } from "lucide-react";
import { toast } from "sonner";

import { GarmentPreview } from "@/components/GarmentPreview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { STATIC_CATALOG, useCatalog } from "@/lib/catalog";
import { CUSTOM_COLOR, DEFAULT_BUILD, type Build } from "@/lib/nox-config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Suez Med '27 — Build Your Hoodie" },
      {
        name: "description",
        content:
          "Design your own Suez University Faculty of Medicine hoodie: pick the silhouette, fit, colorway, print and size, then request your piece.",
      },
      { property: "og:title", content: "Suez Med '27 — Build Your Hoodie" },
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
  options: readonly T[] | T[];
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
                  value === o.name
                    ? "border-primary shadow-sm"
                    : "border-border hover:border-silver/40",
                )}
              />
            ) : (
              <div
                className={cn(
                  "flex size-14 items-center justify-center rounded-lg border-2 bg-surface-2 p-1 text-[10px] text-muted-foreground transition-all",
                  value === o.name
                    ? "border-primary shadow-sm text-primary"
                    : "border-border hover:border-silver/40",
                )}
              >
                {o.name}
              </div>
            )}
            <span
              className={cn(
                "text-[11px]",
                value === o.name ? "text-foreground font-medium" : "text-muted-foreground",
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

const TRANSLATIONS = {
  en: {
    welcome: "Welcome",
    createTitle: "Create Your NOX Hoodie",
    createSub: "Tell us who we're designing for, then start building your piece.",
    fullName: "Full name",
    phone: "Phone number",
    startDesigning: "Start Designing",
    designingFor: "Designing for",
    assistant: "Hoodie design assistant",
    headerTitle: "NOX",
    introUni: "Suez University",
    introFac: "Faculty of Medicine",
    langSwitch: "عربي",
    silhouette: "Silhouette",
    style: "Style",
    fit: "Fit",
    closure: "Closure",
    pocket: "Pocket",
    hood: "Hood",
    colorway: "Colorway",
    custom: "Custom",
    size: "Size",
    selectSize: "Select size",
    yourPiece: "Your piece",
    notes: "Notes (optional)",
    notesPlaceholder: "Names on the sleeve, print size, unknownthing we should know…",
    refPhoto: "Reference photo (optional)",
    refDesc: "Have a hoodie you love? Upload a photo and we'll use it as a reference.",
    saveDesign: "Save Design",
    requestOrder: "Request Order",
    successOrder: "Your request is with the NOX team. They'll contact you to confirm details.",
    successSave: "Saved. You can keep refining and request the order whenever you're ready.",
    enterNameErr: "Please enter your full name.",
    enterPhoneErr: "Please enter a valid phone number.",
    saveErr: "We couldn't save your details. Please try again.",
    noDb: "Database not connected. Continuing in preview mode.",
    fileBig: "The photo must be under 10 MB.",
    uploadErr: "We couldn't upload your photo. Please try again.",
    submitErr: "Something went wrong. Please try again.",
    previewMode: "Preview mode: Your request was simulated (no database connected).",
    designSaved: "Design saved.",
    orderSent: "Order request sent — we'll reach out shortly.",
    front: "front",
    back: "back",
    weight: "Weight (kg)",
    height: "Height (cm)",
    suggestSize: "Suggested size:",
    gender: "Gender",
    male: "Male",
    female: "Female",
  },
  ar: {
    welcome: "مرحباً بكم",
    createTitle: "صمم هودي نوكس الخاص بك",
    createSub: "قل لنا بتصمم لمين، وابدأ في بناء قطعتك.",
    fullName: "الاسم بالكامل",
    phone: "رقم الهاتف",
    startDesigning: "ابدأ التصميم",
    designingFor: "تصميم لـ",
    assistant: "مساعد تصميم الهودي",
    headerTitle: "NOX",
    introUni: "جامعة السويس",
    introFac: "كلية الطب",
    langSwitch: "English",
    silhouette: "الشكل الأساسي",
    style: "الموديل",
    fit: "القصة (Fit)",
    closure: "السوستة",
    pocket: "الجيب",
    hood: "الزعبوط (غطاء الرأس)",
    colorway: "الألوان",
    custom: "مخصص",
    size: "المقاس",
    selectSize: "اختر المقاس",
    yourPiece: "قطعتك",
    notes: "ملاحظات (اختياري)",
    notesPlaceholder: "أسماء على الكم، مقاس الطباعة، أي شيء يجب أن نعرفه...",
    refPhoto: "صورة مرجعية (اختياري)",
    refDesc: "عندك هودي عاجبك؟ ارفع صورته وهنستخدمه كمرجع.",
    saveDesign: "حفظ التصميم",
    requestOrder: "اطلب الآن",
    successOrder: "طلبك مع فريق نوكس. هنتواصل معاك لتأكيد التفاصيل.",
    successSave: "تم الحفظ. تقدر تكمل تعديل وتطلب وقت ما تحب.",
    enterNameErr: "برجاء إدخال اسمك بالكامل.",
    enterPhoneErr: "برجاء إدخال رقم هاتف صحيح.",
    saveErr: "لم نتمكن من حفظ بياناتك. حاول مرة أخرى.",
    noDb: "قاعدة البيانات غير متصلة. سيتم المتابعة في وضع المعاينة.",
    fileBig: "يجب أن تكون الصورة أقل من 10 ميجا.",
    uploadErr: "لم نتمكن من رفع الصورة. حاول مرة أخرى.",
    submitErr: "حدث خطأ ما. حاول مرة أخرى.",
    previewMode: "وضع المعاينة: تم محاكاة طلبك (لا يوجد اتصال بقاعدة البيانات).",
    designSaved: "تم حفظ التصميم.",
    orderSent: "تم إرسال طلبك — سنتواصل معك قريباً.",
    front: "أمام",
    back: "خلف",
    weight: "الوزن (كجم)",
    height: "الطول (سم)",
    suggestSize: "المقاس المناسب لك تقريباً:",
    gender: "النوع",
    male: "ولد",
    female: "بنت",
  },
};

function Builder() {
  const [customer, setCustomer] = useState<{ id: string; name: string } | null>(null);
  const [gateOpen, setGateOpen] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [lang, setLang] = useState<"en" | "ar">("ar");
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  const [build, setBuild] = useState<Build>(DEFAULT_BUILD);
  const [view, setView] = useState<"front" | "back">("front");
  const [zoom, setZoom] = useState(false);
  const [submitting, setSubmitting] = useState<null | "save" | "order">(null);
  const [done, setDone] = useState<null | "save" | "order">(null);

  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");

  const suggested = useMemo(() => {
    const h = parseInt(height);
    const w = parseInt(weight);
    if (!h || !w || isNaN(h) || isNaN(w)) return null;

    let idxH = 0;
    let idxW = 0;

    if (gender === "male") {
      if (h < 165) idxH = 0;
      else if (h < 172) idxH = 1;
      else if (h < 180) idxH = 2;
      else if (h < 186) idxH = 3;
      else if (h < 192) idxH = 4;
      else idxH = 5;

      if (w < 60) idxW = 0;
      else if (w < 70) idxW = 1;
      else if (w < 80) idxW = 2;
      else if (w < 90) idxW = 3;
      else if (w < 100) idxW = 4;
      else idxW = 5;
    } else {
      if (h < 155) idxH = 0;
      else if (h < 162) idxH = 1;
      else if (h < 168) idxH = 2;
      else if (h < 174) idxH = 3;
      else if (h < 180) idxH = 4;
      else idxH = 5;

      if (w < 50) idxW = 0;
      else if (w < 60) idxW = 1;
      else if (w < 70) idxW = 2;
      else if (w < 80) idxW = 3;
      else if (w < 90) idxW = 4;
      else idxW = 5;
    }

    const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
    return sizes[Math.max(idxH, idxW)] ?? "L";
  }, [height, weight, gender]);

  const t = TRANSLATIONS[lang];

  const catalog = useCatalog().data ?? STATIC_CATALOG;
  const [notes, setNotes] = useState("");
  const [refFile, setRefFile] = useState<File | null>(null);

  const set = <K extends keyof Build>(key: K, value: Build[K]) =>
    setBuild((b) => ({ ...b, [key]: value }));

  async function startDesigning() {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      toast.error(t.enterNameErr);
      return;
    }

    const trimmedPhone = phone.trim();
    const phoneRegex = /^[+]?[\d\s-]{8,20}$/;
    if (!phoneRegex.test(trimmedPhone)) {
      toast.error(t.enterPhoneErr);
      return;
    }

    setSaving(true);
    const id = crypto.randomUUID();

    try {
      const { error } = await supabase
        .from("customers")
        .insert({ id, name: trimmedName, phone: trimmedPhone });

      if (error) {
        setSaving(false);
        toast.error(t.saveErr);
        return;
      }
    } catch (e: unknown) {
      console.warn("Supabase not configured or request failed:", e.message);
      toast.error(t.noDb);
    }

    setSaving(false);
    setCustomer({ id, name: trimmedName });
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
          toast.error(t.fileBig);
          return;
        }
        const ext = refFile.name.split(".").pop() ?? "jpg";
        reference_image_path = `${customer.id}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage
          .from("references")
          .upload(reference_image_path, refFile, { contentType: refFile.type });
        if (up.error) {
          setSubmitting(null);
          toast.error(t.uploadErr);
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
        toast.error(t.submitErr);
        return;
      }
    } catch (e: unknown) {
      console.warn("Supabase not configured or request failed:", e.message);
      toast.error(t.previewMode);
    }
    setSubmitting(null);
    setDone(kind);
    toast.success(kind === "save" ? t.designSaved : t.orderSent);

    if (kind === "order") {
      const colorValue = build.color === CUSTOM_COLOR ? build.custom_color : build.color;
      const msg = `مرحباً NOX،
طلب هودي جديد - طب السويس دفعة 2027:
الاسم: ${customer.name}
الموبايل: ${phone}
الموديل: ${build.hoodie_type}
القصة: ${build.fit}
المقاس: ${build.size}
اللون: ${colorValue}
ملاحظات: ${notes.trim() || "لا يوجد"}`;

      let phoneStr = catalog.whatsappNumber.replace(/[^0-9]/g, "");
      if (phoneStr.startsWith("01")) {
        phoneStr = "2" + phoneStr;
      }
      const whatsappUrl = `https://wa.me/${phoneStr}?text=${encodeURIComponent(msg)}`;
      window.open(whatsappUrl, "_blank");
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Intro Animation */}
      {showIntro && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background text-foreground transition-opacity duration-1000">
          <h1 className="animate-pulse text-5xl font-light tracking-[0.3em] text-center px-4 leading-relaxed">
            NOX
          </h1>
          <div
            className="flex items-center gap-4 mt-8 opacity-80"
            dir={lang === "ar" ? "rtl" : "ltr"}
          >
            <div className="size-12 rounded-full overflow-hidden bg-white shrink-0 shadow-lg">
              <img
                src="/logo.png"
                alt="Suez Med Logo"
                className="w-full h-full object-contain"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            </div>
            <div className="text-start">
              <p className="font-display text-sm tracking-widest uppercase opacity-70">
                × {t.introUni}
              </p>
              <p className="text-lg tracking-wider text-primary font-medium">{t.introFac} '27</p>
            </div>
          </div>
        </div>
      )}

      {/* Customer gate */}
      <Dialog open={gateOpen && !customer && !showIntro}>
        <DialogContent
          className="max-w-md border-border bg-surface shadow-panel"
          dir={lang === "ar" ? "rtl" : "ltr"}
        >
          <div className="space-y-1 text-center flex flex-col items-center">
            <div className="flex items-center justify-center gap-4 mb-4">
              <p className="font-display text-3xl tracking-[0.3em]">NOX</p>
              <span className="text-muted-foreground text-sm opacity-50">×</span>
              <div className="size-12 rounded-full overflow-hidden border border-border/50 bg-white">
                <img
                  src="/logo.png"
                  alt="Suez Med Logo"
                  className="w-full h-full object-contain"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
              </div>
            </div>
            <p className="nox-eyebrow">Atelier</p>
            <h2 className="text-2xl font-bold">{t.createTitle}</h2>
            <p className="pt-1 text-sm text-muted-foreground">{t.createSub}</p>
          </div>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t.fullName}</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Alex Tan"
                className="bg-surface-2"
                dir={lang === "ar" ? "rtl" : "ltr"}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">{t.phone}</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={30}
                placeholder="+20 100 000 0000"
                className="bg-surface-2"
                dir={lang === "ar" ? "rtl" : "ltr"}
              />
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button onClick={startDesigning} disabled={saving} className="w-full">
              {saving && <Loader2 className="animate-spin" />}
              {t.startDesigning}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div
          className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6"
          dir={lang === "ar" ? "rtl" : "ltr"}
        >
          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <p
                className="font-display text-2xl leading-none tracking-[0.3em] cursor-pointer"
                onDoubleClick={() => (window.location.href = "/auth")}
              >
                {t.headerTitle}
              </p>
              <p className="truncate text-xs text-muted-foreground mt-1">
                {customer ? `${t.designingFor} ${customer.name}` : t.assistant}
              </p>
            </div>
            <div className="h-8 w-px bg-border mx-2"></div>
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-full overflow-hidden bg-white shrink-0 shadow-sm border border-border/50">
                <img
                  src="/logo.png"
                  alt="Suez Med Logo"
                  className="w-full h-full object-contain"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
              </div>
              <div className="hidden sm:block text-start">
                <p className="text-xs font-medium">{t.introFac}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Class of 2027
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://www.instagram.com/nox.semi.senior/?hl=ar"
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Instagram"
            >
              <Instagram className="size-4" />
            </a>
            <button
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              className="shrink-0 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {t.langSwitch}
            </button>
          </div>
        </div>
      </header>

      <main
        className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1.05fr_1fr]"
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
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
                      view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                    )}
                  >
                    {t[v]}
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
            <h2 className="text-xl">{t.silhouette}</h2>
            <OptionRow
              label={t.style}
              options={catalog.garments.map((g) => g.key as unknown)}
              value={build.hoodie_type}
              onChange={(v) => set("hoodie_type", v)}
            />
            <OptionRow
              label={t.fit}
              options={catalog.fits.map((f) => f.name as unknown)}
              value={build.fit}
              onChange={(v) => set("fit", v)}
            />
            {catalog.fits.find((f) => f.name === build.fit)?.image && (
              <div className="mt-2 flex flex-col items-center rounded-md border border-border bg-surface-2 p-3">
                <img
                  src={catalog.fits.find((f) => f.name === build.fit)!.image!}
                  alt={build.fit}
                  className="h-32 w-auto object-contain"
                />
                <span className="mt-2 text-[10px] text-muted-foreground uppercase tracking-wider">
                  {build.fit} Example
                </span>
              </div>
            )}
            <OptionRow
              label={t.closure}
              options={catalog.closures.map((c) => c.name as unknown)}
              value={build.closure}
              onChange={(v) => set("closure", v)}
            />
            <OptionRow
              label={t.pocket}
              options={catalog.pockets.map((p) => p.name as unknown)}
              value={build.pocket}
              onChange={(v) => set("pocket", v)}
            />
            <OptionRow
              label={t.hood}
              options={catalog.hoods.map((h) => h.name as unknown)}
              value={build.hood}
              onChange={(v) => set("hood", v)}
            />
          </div>

          <div className="nox-panel space-y-4 p-5">
            <h2 className="text-xl">{t.colorway}</h2>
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
                      build.color === c.name ? "border-primary scale-105" : "border-border",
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
                  {t.custom}
                </span>
              </label>
            </div>
          </div>

          <div className="nox-panel space-y-4 p-5">
            <h2 className="text-xl">{t.size}</h2>
            <div className="grid grid-cols-2 gap-4 rounded-md border border-border bg-surface-2 p-4">
              <div className="col-span-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setGender("male")}
                  className={cn(
                    "flex-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    gender === "male"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.male}
                </button>
                <button
                  type="button"
                  onClick={() => setGender("female")}
                  className={cn(
                    "flex-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    gender === "female"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.female}
                </button>
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">{t.height}</Label>
                <Input
                  id="height"
                  type="number"
                  placeholder="175"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="bg-background"
                  dir={lang === "ar" ? "rtl" : "ltr"}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">{t.weight}</Label>
                <Input
                  id="weight"
                  type="number"
                  placeholder="70"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="bg-background"
                  dir={lang === "ar" ? "rtl" : "ltr"}
                />
              </div>
              {suggested && (
                <div className="col-span-2 pt-2 text-center text-sm">
                  <span className="text-muted-foreground">{t.suggestSize} </span>
                  <button
                    onClick={() => set("size", suggested)}
                    className="font-bold text-primary underline decoration-primary/50 underline-offset-4 hover:decoration-primary"
                  >
                    {suggested}
                  </button>
                </div>
              )}
            </div>

            <OptionRow
              label={t.selectSize}
              options={catalog.sizes as unknown}
              value={build.size}
              onChange={(v) => set("size", v)}
            />
          </div>

          <div className="nox-panel space-y-4 p-5">
            <h2 className="text-xl">{t.yourPiece}</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {[
                [t.style, build.hoodie_type],
                [t.fit, build.fit],
                [t.closure, build.closure],
                [t.pocket, build.pocket],
                [t.hood, build.hood],
                [
                  t.colorway,
                  build.color === CUSTOM_COLOR ? (build.custom_color ?? t.custom) : build.color,
                ],
                [t.size, build.size],
              ].map(([k, v]) => (
                <div key={k as string} className="flex min-w-0 flex-col">
                  <dt className="nox-eyebrow">{k as string}</dt>
                  <dd className="truncate text-foreground">{v as string}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-2">
              <Label htmlFor="notes">{t.notes}</Label>
              <textarea
                id="notes"
                value={notes}
                maxLength={1000}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.notesPlaceholder}
                className="min-h-20 w-full rounded-md border border-input bg-surface-2 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref">{t.refPhoto}</Label>
              <Input
                id="ref"
                type="file"
                accept="image/*"
                onChange={(e) => setRefFile(e.target.files?.[0] ?? null)}
                className="bg-surface-2"
              />
              <p className="text-xs text-muted-foreground">{t.refDesc}</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={submitting !== null}
                onClick={() => submit("save")}
              >
                {submitting === "save" ? <Loader2 className="animate-spin" /> : null}
                {t.saveDesign}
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
                {t.requestOrder}
              </Button>
            </div>
            {done && (
              <p className="text-xs text-muted-foreground">
                {done === "order" ? t.successOrder : t.successSave}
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
