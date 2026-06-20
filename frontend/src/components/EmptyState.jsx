export default function EmptyState({ icon, title, description, action }) {
  return (
    <div className="card p-10 text-center">
      {icon ? (
        <div className="mx-auto h-16 w-16 rounded-2xl bg-ink-100 dark:bg-white/5 grid place-items-center text-ink-400 dark:text-ink-500 mb-4">
          {icon}
        </div>
      ) : null}
      <p className="font-display text-lg font-semibold">{title}</p>
      {description ? (
        <p className="text-sm text-ink-500 dark:text-ink-400 mt-1 max-w-md mx-auto">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
