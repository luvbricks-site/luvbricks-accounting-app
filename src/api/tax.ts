// src/api/tax.ts
// Small helper API module for tax tracker

const ACCOUNTING_BASE = "http://localhost:4000/accounting";

// Generic helpers -------------------------------------------------------------

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${ACCOUNTING_BASE}${path}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `HTTP ${res.status} ${res.statusText} when GET ${path}: ${
        text || "no body"
      }`
    );
  }
  return res.json() as Promise<T>;
}

async function postJson<TRequest, TResponse>(
  path: string,
  body: TRequest
): Promise<TResponse> {
  const res = await fetch(`${ACCOUNTING_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `HTTP ${res.status} ${res.statusText} when POST ${path}: ${
        text || "no body"
      }`
    );
  }

  return res.json() as Promise<TResponse>;
}

// Types -----------------------------------------------------------------------

// Matches the TaxPaymentType enum in the backend / Prisma schema.
export type TaxPaymentType =
  | "SALES_TAX"
  | "ESTIMATED_INCOME_TAX"
  | "LLC_FEE"
  | "OTHER";

// Sales-tax summary from GET /accounting/tax/sales
export type SalesTaxSummaryResponse = {
  // Total taxable sales in the period
  taxableSalesCents: number;

  // Optional extra fields if the backend provides them
  nonTaxableSalesCents?: number;
  taxCollectedCents?: number;

  // Approximate tax owed for the period
  salesTaxOwedCents: number;

  // Effective rate, if computed by the backend (e.g. 0.0875 for 8.75%)
  effectiveTaxRate: number | null;

  // Sum of payments recorded against sales tax for the same period/year
  salesTaxPaymentsCents: number;

  // Optional “net due” field (owed – payments)
  netSalesTaxDueCents?: number;

  period: {
    from: string | null; // ISO date
    to: string | null; // ISO date
  };
};

export type TaxPayment = {
  id: number;
  taxYear: number;
  type: TaxPaymentType;
  periodKey: string; // e.g. "2025-Q1", "2025-03"
  amountCents: number;
  paidAtIso: string; // ISO datetime string
  notes: string | null;
};

export type CreateTaxPaymentPayload = {
  taxYear: number;
  type: TaxPaymentType;
  periodKey: string;
  amountCents: number;
  /**
   * ISO date string (yyyy-mm-dd or full ISO). If omitted, backend
   * will default to "now".
   */
  paidAtIso?: string;
  notes?: string;
};

// Income snapshot for a tax year (GET /accounting/tax/income)
export type TaxIncomeResponse = {
  year: number;
  revenueCents: number;
  cogsCents: number;
  operatingExpenseCents: number;
  otherExpenseCents: number;
  netProfitCents: number;
  // Sum of all deductible expenses (COGS + operating + other)
  deductibleExpenseCents: number;
};

// CA LLC fee summary (GET /accounting/tax/llc-fee)
export type LlcFeeSummaryResponse = {
  year: number;
  grossReceiptsCents: number;
  annualTaxCents: number; // base $800 annual LLC tax (in cents)
  additionalFeeCents: number; // tiered LLC fee based on gross receipts
  totalLlcObligationCents: number; // annualTax + additionalFee
  nextPaymentDueIso: string | null; // approximate due date as ISO string
};

// API functions --------------------------------------------------------------

// GET /accounting/tax/sales?from=yyyy-mm-dd&to=yyyy-mm-dd
export async function fetchSalesTaxSummary(params: {
  from: string;
  to: string;
}): Promise<SalesTaxSummaryResponse> {
  const search = new URLSearchParams({
    from: params.from,
    to: params.to,
  }).toString();

  return getJson<SalesTaxSummaryResponse>(`/tax/sales?${search}`);
}

// GET /accounting/tax/payments?taxYear=2025
export async function fetchTaxPayments(
  taxYear: number
): Promise<TaxPayment[]> {
  const search = new URLSearchParams({ taxYear: String(taxYear) }).toString();
  return getJson<TaxPayment[]>(`/tax/payments?${search}`);
}

// POST /accounting/tax/payments
export async function createTaxPayment(
  payload: CreateTaxPaymentPayload
): Promise<TaxPayment> {
  return postJson<CreateTaxPaymentPayload, TaxPayment>(
    "/tax/payments",
    payload
  );
}

// GET /accounting/tax/income?year=2025
export async function fetchTaxIncome(
  year: number
): Promise<TaxIncomeResponse> {
  const search = new URLSearchParams({ year: String(year) }).toString();
  return getJson<TaxIncomeResponse>(`/tax/income?${search}`);
}

// GET /accounting/tax/llc-fee?year=2025
export async function fetchLlcFeeSummary(
  year: number
): Promise<LlcFeeSummaryResponse> {
  const search = new URLSearchParams({ year: String(year) }).toString();
  return getJson<LlcFeeSummaryResponse>(`/tax/llc-fee?${search}`);
}
