interface StatCardProps {
  label: string;
  value: string;
  tone?: "default" | "positive" | "negative";
}

export function StatCard({ label, value, tone = "default" }: StatCardProps) {
  const toneClasses =
    tone === "positive"
      ? "border-mint/30 bg-mint/10 text-mint"
      : tone === "negative"
        ? "border-danger/30 bg-danger/10 text-danger"
        : "border-white/70 bg-white/80 text-ink";

  return (
    <div className={`rounded-3xl border p-5 shadow-panel backdrop-blur ${toneClasses}`}>
      <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-3 text-3xl font-bold">{value}</div>
    </div>
  );
}
