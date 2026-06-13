export function SignalQualityBadge({ score }: { score: number }) {
  const classes =
    score >= 80
      ? "bg-mint/15 text-mint"
      : score >= 65
        ? "bg-accent/15 text-accent"
        : "bg-danger/15 text-danger";

  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${classes}`}>{score}/100</span>;
}
