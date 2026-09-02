export default function Spinner({ size = 16, label }) {
  return (
    <span className="inline-flex items-center gap-2" role="status" aria-live="polite">
      <span
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          border: "2px solid var(--border-strong)",
          borderTopColor: "var(--primary)",
          display: "inline-block",
          animation: "spin .7s linear infinite",
        }}
      />
      {label && <span className="text-xs" style={{ color: "var(--ink-soft)" }}>{label}</span>}
      <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
    </span>
  );
}
