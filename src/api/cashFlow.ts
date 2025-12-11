// src/api/cashFlow.ts
import { API_BASE_URL } from "../config";

export type CashFlowAccountRow = {
  code: string;
  name: string;
  inflowCents: number;
  outflowCents: number;
  netCents: number;
};

export type CashFlowBucketSummary = {
  inflowCents: number;
  outflowCents: number;
  netCents: number;
  /**
   * Optional list of accounts contributing to this bucket.
   * For the preview endpoint this may be omitted.
   */
  accounts?: CashFlowAccountRow[];
};

export type CashFlowPreviewResponse = {
  operating: CashFlowBucketSummary;
  investing: CashFlowBucketSummary;
  financing: CashFlowBucketSummary;
};

/**
 * Full cash-flow statement:
 * same buckets as the preview, plus a period.
 */
export type CashFlowResponse = CashFlowPreviewResponse & {
  period: {
    from: string | null;
    to: string | null;
  };
};

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`);
  if (!res.ok) {
    const message = await res.text().catch(() => "");
    throw new Error(
      `HTTP ${res.status} ${res.statusText} when calling ${path}${
        message ? ` – ${message}` : ""
      }`
    );
  }
  return (await res.json()) as T;
}

export function fetchCashFlowPreview(): Promise<CashFlowPreviewResponse> {
  return getJson<CashFlowPreviewResponse>("/accounting/cash-flow-preview");
}

export function fetchCashFlow(): Promise<CashFlowResponse> {
  return getJson<CashFlowResponse>("/accounting/cash-flow");
}
