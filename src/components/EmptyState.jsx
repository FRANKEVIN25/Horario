/** Estado vacío: dice qué falta y ofrece la acción para resolverlo. */
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center text-center py-8 px-4">
      {Icon && (
        <div
          className="flex items-center justify-center rounded-2xl mb-3"
          style={{ width: 44, height: 44, background: "var(--primary-soft)", color: "var(--primary-soft-ink)" }}
        >
          <Icon size={20} />
        </div>
      )}
      <p className="text-sm font-medium">{title}</p>
      {description && (
        <p className="text-xs mt-1 max-w-[26ch] leading-relaxed" style={{ color: "var(--ink-soft)" }}>
          {description}
        </p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
