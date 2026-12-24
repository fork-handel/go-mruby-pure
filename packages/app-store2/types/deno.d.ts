// Minimal ambient types for Deno.test as used by the queries/commands test
// scaffolds (app-store2 runs its suites with `deno test`, not jest). Only the
// surface the canonical test shapes use is declared.
interface DenoTestContext {
  step(
    name: string,
    fn: (t: DenoTestContext) => Promise<void> | void,
  ): Promise<void>;
}

declare const Deno: {
  test(name: string, fn: (t: DenoTestContext) => Promise<void> | void): void;
  test(
    options: { name: string; fn: (t: DenoTestContext) => Promise<void> | void },
  ): void;
};
