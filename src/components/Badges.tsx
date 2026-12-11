const SEV: Record<string, string> = {
  CRITICAL: "bg-crit text-white",
  HIGH: "bg-high text-white",
  MEDIUM: "bg-med/15 text-med",
  LOW: "bg-low/15 text-low",
};

export function SeverityBadge({ severity }: { severity: string }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${SEV[severity]}`}>{severity.toLowerCase()}</span>;
}

export function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-sm text-low">pending</span>;
  const color = score >= 80 ? "text-good" : score >= 50 ? "text-med" : "text-crit";
  return <span className={`font-mono text-lg font-medium ${color}`}>{score}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING: "text-low", RUNNING: "text-accent", DONE: "text-good", FAILED: "text-crit",
  };
  return <span className={`text-xs font-medium ${map[status]}`}>{status.toLowerCase()}</span>;
}
