interface ReportTimestampProps {
  timestamp?: string | null;
  className?: string;
}

export function ReportTimestamp({
  timestamp,
  className,
}: ReportTimestampProps) {
  if (!timestamp) return null;

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return (
      <span className={className}>
        Last checked (server time): unavailable
      </span>
    );
  }

  const formattedTime = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);

  return (
    <time dateTime={timestamp} className={className}>
      Last checked (server time): {formattedTime} IST
    </time>
  );
}
