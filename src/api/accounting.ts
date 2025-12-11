// src/api/accounting.ts

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

// ---------- PROFIT & LOSS ----------

export type ProfitAndLossTotals = {
  revenueCents: number;
  cogsCents: number;
  operatingExpenseCents: number;
  otherExpenseCents: number;
  grossProfitCents: number;
  netProfitCents: number;
};

export type ProfitAndLossResponse = {
  period: {
    from: string | null;
    to: string | null;
  };
  totals: ProfitAndLossTotals;
};

export async function fetchProfitAndLoss(params?: {
  from?: string;
  to?: string;
}): Promise<ProfitAndLossResponse> {
  const url = new URL(`${API_BASE}/accounting/profit-and-loss`);

  if (params?.from) url.searchParams.set("from", params.from);
  if (params?.to) url.searchParams.set("to", params.to);

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching profit & loss`);
  }

  return (await res.json()) as ProfitAndLossResponse;
}

// ---------- BALANCE SHEET ----------

export type BalanceSheetRow = {
  code: string;
  name: string;
  group: string | null;
  balanceCents: number;
};

export type BalanceSheetResponse = {
  asOf: string;
  totals: {
    assetsCents: number;
    liabilitiesCents: number;
    equityCents: number;
    netIncomeCents: number;
  };
  sections: {
    assets: BalanceSheetRow[];
    liabilities: BalanceSheetRow[];
    equity: BalanceSheetRow[];
  };
};

export async function fetchBalanceSheet(
  asOf?: string
): Promise<BalanceSheetResponse> {
  const url = new URL(`${API_BASE}/accounting/balance-sheet`);
  if (asOf) url.searchParams.set("asOf", asOf);

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching balance sheet`);
  }

  return (await res.json()) as BalanceSheetResponse;
}
