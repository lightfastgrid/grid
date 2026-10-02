import type { RowDataTransactionResult } from "@lightfastgrid/core";

export const ASYNC_TRANSACTION_EVENT_LOG_INTERVAL_MS = 1_000;

export interface AsyncTransactionEventLogSummary {
  readonly flushCount: number;
  readonly transactionCount: number;
  readonly addCount: number;
  readonly updateCount: number;
  readonly removeCount: number;
  readonly skippedCount: number;
}

export interface AsyncTransactionEventLogCoalescer {
  record(
    results: readonly RowDataTransactionResult[],
  ): AsyncTransactionEventLogSummary | null;
}

export interface AsyncTransactionEventLogCoalescerOptions {
  readonly intervalMs?: number;
  readonly now?: () => number;
}

/**
 * Reduces high-frequency async flushes to bounded primitive summaries.
 * No transaction rows or result arrays are retained between calls.
 */
export function createAsyncTransactionEventLogCoalescer(
  options: AsyncTransactionEventLogCoalescerOptions = {},
): AsyncTransactionEventLogCoalescer {
  const intervalMs =
    options.intervalMs ?? ASYNC_TRANSACTION_EVENT_LOG_INTERVAL_MS;
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new Error("Async transaction event-log interval must be positive.");
  }
  const now = options.now ?? (() => performance.now());
  let lastPublishedAt: number | null = null;
  let flushCount = 0;
  let transactionCount = 0;
  let addCount = 0;
  let updateCount = 0;
  let removeCount = 0;
  let skippedCount = 0;

  return {
    record(results) {
      const recordedAt = now();
      flushCount += 1;
      transactionCount += results.length;
      for (const result of results) {
        addCount += result.addCount;
        updateCount += result.updateCount;
        removeCount += result.removeCount;
        skippedCount += result.skippedCount;
      }

      if (
        lastPublishedAt !== null &&
        recordedAt - lastPublishedAt < intervalMs
      ) {
        return null;
      }

      const summary = Object.freeze({
        flushCount,
        transactionCount,
        addCount,
        updateCount,
        removeCount,
        skippedCount,
      });
      lastPublishedAt = recordedAt;
      flushCount = 0;
      transactionCount = 0;
      addCount = 0;
      updateCount = 0;
      removeCount = 0;
      skippedCount = 0;
      return summary;
    },
  };
}
