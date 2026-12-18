export function PageLoading({ label = "Loading workspace..." }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4 py-12">
      <div className="flex items-center gap-3 rounded-xl border border-cyan-400/20 bg-card/80 px-5 py-3 text-xs font-mono text-cyan-200">
        <span className="size-2.5 animate-pulse rounded-full bg-cyan-400" />
        <span>{label}</span>
      </div>
    </div>
  );
}
