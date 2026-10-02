export const NEGATIVE_DIAGNOSTICS: Record<
  string,
  {
    file: string;
    diagnostics: Array<{
      code: string;
      message: RegExp;
      binding?: RegExp;
    }>;
  }
>;

export const NEGATIVE_PATTERNS: Record<string, RegExp[]>;

export function parseNgcDiagnostics(output: string): Array<{
  file: string;
  line: number;
  column: number;
  code: string;
  message: string;
}>;

export function matchNegativeDiagnostics(
  id: string,
  output: string,
):
  | { ok: true; diagnostics: Array<{ file: string; code: string; message: string }> }
  | {
      ok: false;
      reason: string;
      diagnostics: Array<{ file: string; code: string; message: string }>;
    };

export function assertUnrelatedCannotSatisfyOutputNegatives(): void;
