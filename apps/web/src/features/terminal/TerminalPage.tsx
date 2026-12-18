/** Placeholder only — the real rotating QR + countdown ring + redemption result
 * states arrive in M6. This proves the full-screen dark shell and scale (readable
 * from 2m) work; it renders no real challenge data. */
export function TerminalPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 p-8 text-center">
      <div className="flex h-72 w-72 items-center justify-center rounded-card border-4 border-dashed border-border">
        <span className="text-lg text-muted-foreground">QR arrives in M6</span>
      </div>
      <p className="text-4xl font-light tabular-nums">Entrance Terminal</p>
    </div>
  );
}
