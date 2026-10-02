/**
 * Shared Angular template-negative diagnostic expectations.
 * Used by package-output/source fixture compilation and Stage 4a
 * installed-package acceptance.
 */

export const NEGATIVE_DIAGNOSTICS = {
  'invalid-rows': {
    file: 'negative-invalid-rows.ts',
    diagnostics: [
      {
        code: 'TS2322',
        message:
          /Type 'number' is not assignable to type 'RowData\[\]'/,
        binding: /\[rows\]/,
      },
    ],
  },
  'wrong-output': {
    file: 'negative-wrong-output.ts',
    diagnostics: [
      {
        code: 'TS2345',
        message:
          /Argument of type 'LightFastGridSelectionChangedEvent' is not assignable to parameter of type 'string'/,
        binding: /selectionChanged/,
      },
    ],
  },
  'ready-payload': {
    file: 'negative-ready-payload.ts',
    diagnostics: [
      {
        code: 'TS2345',
        message:
          /Argument of type 'undefined' is not assignable to parameter of type '\{ required: true; \}'/,
        binding: /gridReady/,
      },
    ],
  },
  'invalid-context': {
    file: 'negative-invalid-context.ts',
    diagnostics: [
      {
        code: 'TS2339',
        message:
          /Property 'host' does not exist on type 'AngularRowActionRenderContext'/,
      },
      {
        code: 'TS2339',
        message:
          /Property 'notAField' does not exist on type 'AngularRowActionRenderContext'/,
      },
    ],
  },
};

/** @deprecated Prefer NEGATIVE_DIAGNOSTICS; kept for call-site migration. */
export const NEGATIVE_PATTERNS = Object.fromEntries(
  Object.entries(NEGATIVE_DIAGNOSTICS).map(([id, spec]) => [
    id,
    spec.diagnostics.map((item) => item.message),
  ]),
);

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

/**
 * Parse `ngc` / tsc styled diagnostic lines into structured entries.
 * @param {string} output
 */
export function parseNgcDiagnostics(output) {
  const text = String(output).replace(ANSI, '');
  const diagnostics = [];
  const header =
    /([^\s:][^:\n]*?\.(?:ts|tsx|js)):(\d+):(\d+)\s+-\s+error\s+(TS\d+):\s*([^\n]+)/g;
  let match;
  while ((match = header.exec(text)) !== null) {
    diagnostics.push({
      file: match[1].replace(/\\/g, '/'),
      line: Number(match[2]),
      column: Number(match[3]),
      code: match[4],
      message: match[5].trim(),
    });
  }
  return diagnostics;
}

function fileMatches(actualPath, expectedFile) {
  const normalized = actualPath.replace(/\\/g, '/');
  return (
    normalized === expectedFile ||
    normalized.endsWith(`/${expectedFile}`) ||
    normalized.endsWith(expectedFile)
  );
}

/**
 * @param {string} id
 * @param {string} output
 * @returns {{ ok: true, diagnostics: object[] } | { ok: false, reason: string, diagnostics: object[] }}
 */
export function matchNegativeDiagnostics(id, output) {
  const spec = NEGATIVE_DIAGNOSTICS[id];
  if (!spec) {
    return { ok: false, reason: `unknown negative id ${id}`, diagnostics: [] };
  }
  const text = String(output).replace(ANSI, '');
  const diagnostics = parseNgcDiagnostics(output);
  if (diagnostics.length === 0) {
    return {
      ok: false,
      reason: 'no structured TS diagnostics parsed from compiler output',
      diagnostics,
    };
  }

  const unexpected = [];
  const matched = spec.diagnostics.map(() => false);

  for (const diagnostic of diagnostics) {
    if (!fileMatches(diagnostic.file, spec.file)) {
      unexpected.push(
        `${diagnostic.code} in unexpected file ${diagnostic.file}`,
      );
      continue;
    }
    let claimed = false;
    for (let index = 0; index < spec.diagnostics.length; index += 1) {
      if (matched[index]) {
        continue;
      }
      const expected = spec.diagnostics[index];
      if (diagnostic.code !== expected.code) {
        continue;
      }
      if (!expected.message.test(diagnostic.message)) {
        continue;
      }
      matched[index] = true;
      claimed = true;
      break;
    }
    if (!claimed) {
      unexpected.push(
        `${diagnostic.code}: ${diagnostic.message} (unmatched in ${spec.file})`,
      );
    }
  }

  const missing = spec.diagnostics
    .map((expected, index) =>
      matched[index]
        ? null
        : `${expected.code} ${String(expected.message)}`,
    )
    .filter(Boolean);

  if (missing.length > 0 || unexpected.length > 0) {
    return {
      ok: false,
      reason: [
        missing.length > 0 ? `missing: ${missing.join('; ')}` : null,
        unexpected.length > 0 ? `unexpected: ${unexpected.join('; ')}` : null,
      ]
        .filter(Boolean)
        .join(' | '),
      diagnostics,
    };
  }

  for (const expected of spec.diagnostics) {
    if (expected.binding && !expected.binding.test(text)) {
      return {
        ok: false,
        reason: `missing binding/property context ${String(expected.binding)}`,
        diagnostics,
      };
    }
  }

  return { ok: true, diagnostics };
}

/**
 * Prove that an unrelated assignability error cannot satisfy an
 * output-negative expectation even when it mentions the fixture file.
 */
export function assertUnrelatedCannotSatisfyOutputNegatives() {
  const unrelatedInWrongOutputFile = `
compiler-fixtures/negative-wrong-output.ts:1:1 - error TS2322: Type 'number' is not assignable to type 'string'.
`;
  const unrelatedInReadyFile = `
compiler-fixtures/negative-ready-payload.ts:1:1 - error TS2322: Type 'number' is not assignable to type 'string'.
`;
  const wrongEventType = `
compiler-fixtures/negative-wrong-output.ts:8:63 - error TS2345: Argument of type 'number' is not assignable to parameter of type 'string'.
`;

  for (const [id, sample] of [
    ['wrong-output', unrelatedInWrongOutputFile],
    ['ready-payload', unrelatedInReadyFile],
    ['wrong-output', wrongEventType],
  ]) {
    const result = matchNegativeDiagnostics(id, sample);
    if (result.ok) {
      throw new Error(
        `Unrelated diagnostic incorrectly satisfied ${id}: ${sample}`,
      );
    }
  }
}
