import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import * as XLSX from "xlsx-js-style";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { CatalogManager } from "@/components/admin/CatalogManager";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "NOX Admin — Requests & insights" },
      {
        name: "description",
        content: "Customer records, hoodie design requests and demand insights for NOX.",
      },
      { property: "og:title", content: "NOX Admin — Requests & insights" },
      {
        property: "og:description",
        content: "Customer records, hoodie design requests and demand insights for NOX.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
  errorComponent: ({ error }) => (
    <div className="p-8 text-sm text-muted-foreground" role="alert">
      {error.message}
    </div>
  ),
});

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  completed: boolean;
  created_at: string;
};

type RequestRow = {
  id: string;
  customer_id: string;
  hoodie_type: string;
  fit: string;
  closure: string;
  pocket: string;
  hood: string;
  color: string;
  design: string;
  design_category: string;
  placement: string;
  size: string;
  saved_only: boolean;
  custom_color: string | null;
  notes: string | null;
  reference_image_path: string | null;
  created_at: string;
};

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--color-chart-6)",
];

function tally(rows: RequestRow[], key: keyof RequestRow) {
  const counts = new Map<string, number>();
  for (const r of rows) {
    const v = String(r[key]);
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

function fmt(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ChartCard({
  title,
  data,
  type = "bar",
}: {
  title: string;
  data: { name: string; value: number }[];
  type?: "bar" | "pie";
}) {
  return (
    <div className="nox-panel p-4">
      <p className="nox-eyebrow">{title}</p>
      <div className="mt-3 h-52">
        {data.length === 0 ? (
          <p className="pt-16 text-center text-xs text-muted-foreground">No data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {type === "bar" ? (
              <BarChart data={data}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                  interval={0}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis hide allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {data.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={42} outerRadius={70}>
                  {data.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

function StoreSettings() {
  const qc = useQueryClient();
  const [number, setNumber] = useState("");

  const rows = useQuery({
    queryKey: ["whatsapp-setting"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("catalog_items")
        .select("*")
        .eq("kind", "category")
        .eq("name", "SYS_WHATSAPP");
      if (error) throw error;
      if (data && data.length > 0) {
        setNumber(data[0].hex || "");
      }
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const n = number.trim();
      if (!n) throw new Error("Enter a WhatsApp number");

      const existing = rows.data?.[0];
      if (existing) {
        const { error } = await supabase
          .from("catalog_items")
          .update({ hex: n })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("catalog_items")
          .insert({ kind: "category", name: "SYS_WHATSAPP", hex: n, active: true });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("WhatsApp number saved.");
      qc.invalidateQueries({ queryKey: ["whatsapp-setting"] });
      qc.invalidateQueries({ queryKey: ["catalog"] });
      qc.invalidateQueries({ queryKey: ["catalog-admin"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="nox-panel space-y-4 p-5">
      <div>
        <h2 className="text-lg">Store Settings</h2>
        <p className="text-xs text-muted-foreground">
          Configure general store settings like your WhatsApp contact number.
        </p>
      </div>
      <div className="flex max-w-sm items-end gap-3">
        <div className="flex-1 space-y-2">
          <Label htmlFor="whatsapp">WhatsApp Number (e.g. 20100...)</Label>
          <Input
            id="whatsapp"
            placeholder="201000000000"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            className="bg-surface-2"
          />
        </div>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? <Loader2 className="animate-spin" /> : <Save />}
          Save
        </Button>
      </div>
    </section>
  );
}

function AdminPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [isExporting, setIsExporting] = useState(false);

  const customers = useQuery({
    queryKey: ["customers"],
    queryFn: async (): Promise<Customer[]> => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Customer[];
    },
  });

  const requests = useQuery({
    queryKey: ["design_requests"],
    queryFn: async (): Promise<RequestRow[]> => {
      const { data, error } = await supabase
        .from("design_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as RequestRow[];
    },
  });

  const resetData = useMutation({
    mutationFn: async () => {
      if (
        !confirm(
          "Are you sure you want to delete ALL customers and design requests? This cannot be undone.",
        )
      ) {
        throw new Error("Cancelled");
      }
      // Delete design_requests first due to foreign key
      const { error: err1 } = await supabase
        .from("design_requests")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (err1) throw err1;

      const { error: err2 } = await supabase
        .from("customers")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (err2) throw err2;
    },
    onSuccess: () => {
      toast.success("All test data has been deleted.");
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["design_requests"] });
    },
    onError: (e: Error) => {
      if (e.message !== "Cancelled") toast.error(e.message);
    },
  });

  const toggleCompleted = useMutation({
    mutationFn: async (c: Customer) => {
      const { error } = await supabase
        .from("customers")
        .update({ completed: !c.completed })
        .eq("id", c.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customers"] }),
  });

  const rows = requests.data ?? [];
  const customerMap = new Map((customers.data ?? []).map((c) => [c.id, c]));

  const error = customers.error ?? requests.error;

  const exportToExcel = async () => {
    if (!rows.length) return;
    setIsExporting(true);

    try {
      const formattedData = await Promise.all(
        rows.map(async (r) => {
          const c = customerMap.get(r.customer_id);

          let photoLink = "No Photo";
          if (r.reference_image_path) {
            const { data } = await supabase.storage
              .from("references")
              .createSignedUrl(r.reference_image_path, 60 * 60 * 24 * 7); // 7 days expiry
            if (data?.signedUrl) {
              photoLink = data.signedUrl;
            }
          }

          return {
            "Customer Name": c?.name ?? "Unknown",
            "Phone Number": c?.phone || "—",
            Style: r.hoodie_type,
            Fit: r.fit,
            Closure: r.closure,
            Pocket: r.pocket,
            Hood: r.hood,
            Color: r.custom_color ? `Custom (${r.custom_color})` : r.color,
            Size: r.size,
            Notes: r.notes || "",
            "Photo Link": photoLink,
            Type: r.saved_only ? "Saved" : "Order Request",
            Date: fmt(r.created_at),
          };
        }),
      );

      const worksheet = XLSX.utils.json_to_sheet(formattedData);

      // Post-process the worksheet to add HYPERLINK formula for photos
      const range = XLSX.utils.decode_range(worksheet["!ref"]!);
      for (let R = range.s.r + 1; R <= range.e.r; ++R) {
        // Photo Link is the 10th column (0-indexed, so J = 10)
        const cellAddress = XLSX.utils.encode_cell({ c: 10, r: R });
        const cell = worksheet[cellAddress];
        if (cell && cell.v && cell.v.toString().startsWith("http")) {
          worksheet[cellAddress] = {
            t: "s",
            v: "View Photo",
            f: `HYPERLINK("${cell.v}", "View Photo")`,
          };
        }
      }

      // Set column widths for better formatting
      worksheet["!cols"] = [
        { wch: 20 }, // Customer Name
        { wch: 15 }, // Phone Number
        { wch: 15 }, // Style
        { wch: 15 }, // Fit
        { wch: 15 }, // Closure
        { wch: 18 }, // Pocket
        { wch: 15 }, // Hood
        { wch: 18 }, // Color
        { wch: 10 }, // Size
        { wch: 35 }, // Notes
        { wch: 15 }, // Photo Link
        { wch: 15 }, // Type
        { wch: 15 }, // Date
      ];

      // Styling configuration
      const headerStyle = {
        font: { bold: true, color: { rgb: "FFFFFF" }, sz: 12 },
        fill: { fgColor: { rgb: "141414" } }, // NOX black
        alignment: { horizontal: "center", vertical: "center", wrapText: true },
        border: {
          top: { style: "thin", color: { rgb: "555555" } },
          bottom: { style: "thin", color: { rgb: "555555" } },
          left: { style: "thin", color: { rgb: "555555" } },
          right: { style: "thin", color: { rgb: "555555" } },
        },
      };

      const dataStyle = {
        font: { sz: 11, color: { rgb: "333333" } },
        alignment: { horizontal: "center", vertical: "center", wrapText: true },
        border: {
          bottom: { style: "thin", color: { rgb: "EEEEEE" } },
          left: { style: "thin", color: { rgb: "EEEEEE" } },
          right: { style: "thin", color: { rgb: "EEEEEE" } },
        },
      };

      const keys = Object.keys(worksheet);
      keys.forEach((key) => {
        if (key.startsWith("!")) return; // Skip special keys like !ref, !cols
        const isHeader = key.replace(/[a-zA-Z]/g, "") === "1"; // Row 1 is header
        worksheet[key].s = isHeader ? headerStyle : dataStyle;
      });

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Design Requests");
      XLSX.writeFile(workbook, "NOX_Design_Requests.xlsx");
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl leading-none tracking-[0.3em]">NOX</p>
            <p className="text-xs text-muted-foreground">Admin dashboard</p>
          </div>
          <Button variant="secondary" onClick={() => navigate({ to: "/" })}>
            Builder
          </Button>
          <Button
            variant="secondary"
            onClick={async () => {
              await supabase.auth.signOut();
              navigate({ to: "/auth" });
            }}
          >
            Sign out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <p className="nox-panel p-4 text-sm text-muted-foreground" role="alert">
            You don't have admin access to this data yet.
          </p>
        )}

        <div className="flex justify-end">
          <Button
            variant="destructive"
            size="sm"
            className="gap-2"
            onClick={() => resetData.mutate()}
            disabled={resetData.isPending}
          >
            {resetData.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
            Reset Test Data
          </Button>
        </div>

        <StoreSettings />

        <CatalogManager />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ChartCard title="Most requested fit" data={tally(rows, "fit")} />
          <ChartCard title="Top colors" data={tally(rows, "color")} type="pie" />
          <ChartCard title="Most selected style" data={tally(rows, "hoodie_type")} />
          <ChartCard title="Most common size" data={tally(rows, "size")} />
          <ChartCard
            title="Popular design theme"
            data={tally(rows, "design_category")}
            type="pie"
          />
          <ChartCard title="Closure preference" data={tally(rows, "closure")} />
        </div>

        <section className="nox-panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-lg">Customers</h2>
            <span className="text-xs text-muted-foreground">
              {customers.data?.length ?? 0} total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left">
                <tr className="border-b border-border">
                  <th className="px-4 py-2 nox-eyebrow">Name</th>
                  <th className="px-4 py-2 nox-eyebrow">Phone</th>
                  <th className="px-4 py-2 nox-eyebrow">Date</th>
                  <th className="px-4 py-2 nox-eyebrow">Completed</th>
                </tr>
              </thead>
              <tbody>
                {(customers.data ?? []).map((c) => (
                  <tr key={c.id} className="border-b border-border/60">
                    <td className="px-4 py-2">{c.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{c.phone ?? "—"}</td>
                    <td className="px-4 py-2 text-muted-foreground">{fmt(c.created_at)}</td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => toggleCompleted.mutate(c)}
                        className="rounded-full border border-border px-3 py-1 text-xs"
                      >
                        {c.completed ? "Completed" : "Mark complete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="nox-panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg">Design requests</h2>
              <span className="text-xs text-muted-foreground">{rows.length} total</span>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={exportToExcel}
              disabled={isExporting}
              className="h-8 gap-1.5 text-xs"
            >
              {isExporting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              {isExporting ? "Exporting..." : "Export to Excel"}
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-sm">
              <thead className="text-left">
                <tr className="border-b border-border">
                  {[
                    "Customer",
                    "Style",
                    "Fit",
                    "Closure",
                    "Pocket",
                    "Hood",
                    "Color",
                    "Size",
                    "Notes",
                    "Photo",
                    "Type",
                    "Date",
                  ].map((h) => (
                    <th key={h} className="px-3 py-2 nox-eyebrow">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-border/60">
                    <td className="px-3 py-2">{customerMap.get(r.customer_id)?.name ?? "—"}</td>
                    <td className="px-3 py-2">{r.hoodie_type}</td>
                    <td className="px-3 py-2">{r.fit}</td>
                    <td className="px-3 py-2">{r.closure}</td>
                    <td className="px-3 py-2">{r.pocket}</td>
                    <td className="px-3 py-2">{r.hood}</td>
                    <td className="px-3 py-2">
                      {r.custom_color ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="size-3 rounded-full border border-border"
                            style={{ backgroundColor: r.custom_color }}
                          />
                          {r.custom_color}
                        </span>
                      ) : (
                        r.color
                      )}
                    </td>
                    <td className="px-3 py-2">{r.size}</td>
                    <td
                      className="max-w-64 truncate px-3 py-2 text-muted-foreground"
                      title={r.notes ?? ""}
                    >
                      {r.notes || "—"}
                    </td>
                    <td className="px-3 py-2">
                      {r.reference_image_path ? (
                        <button
                          type="button"
                          className="text-xs underline"
                          onClick={async () => {
                            const { data } = await supabase.storage
                              .from("references")
                              .createSignedUrl(r.reference_image_path!, 600);
                            if (data?.signedUrl) window.open(data.signedUrl, "_blank");
                          }}
                        >
                          View
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {r.saved_only ? "Saved" : "Order request"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{fmt(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
