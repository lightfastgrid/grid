export {
  assertUnrelatedCannotSatisfyOutputNegatives,
  matchNegativeDiagnostics,
  NEGATIVE_DIAGNOSTICS,
  NEGATIVE_PATTERNS,
} from './negativeDiagnostics';

export function compileNgcFixture(options: {
  mode: string;
  kind: string;
  id?: string | null;
}): {
  status: number;
  stdout: string;
  stderr: string;
  output: string;
};
