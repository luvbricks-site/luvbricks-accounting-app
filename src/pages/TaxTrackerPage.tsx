// src/pages/TaxTrackerPage.tsx
import React, { useEffect, useState } from "react";
import {
  fetchSalesTaxSummary,
  fetchTaxPayments,
  createTaxPayment,
  fetchTaxIncome,
  fetchLlcFeeSummary,
} from "../api/tax";
import type {
  SalesTaxSummaryResponse,
  TaxPayment,
  TaxPaymentType,
  TaxIncomeResponse,
  LlcFeeSummaryResponse,
} from "../api/tax";
import { formatCents } from "../utils/money";

function formatDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Small helper for money display
function Money({ cents }: { cents: number }) {
  const style: React.CSSProperties = {
    fontWeight: 600,
    color: cents >= 0 ? "#15803d" : "#b91c1c",
  };
  return <span style={style}>{formatCents(cents)}</span>;
}

// ---------------------------------------------------------------------------

type FormState = {
  type: TaxPaymentType;
  periodKey: string;
  amountDollars: string; // user input, we convert to cents
  paidAt: string; // yyyy-mm-dd
  notes: string;
};

const TaxTrackerPage: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const [year, setYear] = useState<number>(currentYear);
  const [from, setFrom] = useState<string>(
    formatDateInput(new Date(currentYear, 0, 1))
  );
  const [to, setTo] = useState<string>(formatDateInput(new Date()));

  const [summary, setSummary] = useState<SalesTaxSummaryResponse | null>(null);
  const [income, setIncome] = useState<TaxIncomeResponse | null>(null);
  const [llcFee, setLlcFee] = useState<LlcFeeSummaryResponse | null>(null);
  const [payments, setPayments] = useState<TaxPayment[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>({
    type: "SALES_TAX",
    periodKey: "",
    amountDollars: "",
    paidAt: formatDateInput(new Date()),
    notes: "",
  });

  // Estimated tax calculator – user-adjustable blended rate (%)
  const [estimatedRatePercent, setEstimatedRatePercent] = useState<number>(25);

  // Load summary + income + LLC fee + payments --------------------------------
  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      const [sales, pay, inc, llc] = await Promise.all([
        fetchSalesTaxSummary({ from, to }),
        fetchTaxPayments(year),
        fetchTaxIncome(year),
        fetchLlcFeeSummary(year),
      ]);

      setSummary(sales);
      setPayments(pay);
      setIncome(inc);
      setLlcFee(llc);
    } catch (err: unknown) {
      console.error("Failed to load tax data", err);
      const msg =
        err instanceof Error ? err.message : "Failed to load tax data";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // initial load
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When user changes year or date range and hits "Refresh"
  async function handleRefresh(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await loadData();
  }

  // Record a new tax payment --------------------------------------------------
  async function handleRecordPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const rawAmount = form.amountDollars.trim();
    const amountNumber = rawAmount === "" ? 0 : Number(rawAmount);

    if (Number.isNaN(amountNumber) || amountNumber <= 0) {
      setError("Enter a valid payment amount greater than zero.");
      return;
    }

    const amountCents = Math.round(amountNumber * 100);

    try {
      setError(null);

      await createTaxPayment({
        taxYear: year,
        type: form.type,
        periodKey: form.periodKey.trim(),
        amountCents,
        paidAtIso: form.paidAt || undefined,
        notes: form.notes.trim() || undefined,
      });

      // Reload data so summary + payment list update
      await loadData();

      // Reset amount/notes but keep year/type/period
      setForm((prev) => ({
        ...prev,
        amountDollars: "",
        notes: "",
      }));
    } catch (err: unknown) {
      console.error("Failed to record tax payment", err);
      const msg =
        err instanceof Error ? err.message : "Failed to record tax payment";
      setError(msg);
    }
  }

  // ---------------------------------------------------------------------------
  // Derived numbers for display

  const netSalesTaxDueCents: number | null = summary
    ? summary.netSalesTaxDueCents ??
      summary.salesTaxOwedCents - summary.salesTaxPaymentsCents
    : null;

  const incomeTaxPaymentsCents = payments
    .filter((p) => p.type === "ESTIMATED_INCOME_TAX")
    .reduce((sum, p) => sum + p.amountCents, 0);

  const llcFeePaymentsCents = payments
    .filter((p) => p.type === "LLC_FEE")
    .reduce((sum, p) => sum + p.amountCents, 0);

  const netProfitCents = income?.netProfitCents ?? 0;
  const deductibleExpenseCents = income?.deductibleExpenseCents ?? 0;

  const effectiveRateFraction = estimatedRatePercent / 100;
  const estimatedAnnualIncomeTaxCents = Math.round(
    netProfitCents * effectiveRateFraction
  );
  const estimatedQuarterlyPaymentCents = Math.round(
    estimatedAnnualIncomeTaxCents / 4
  );
  const estimatedRemainingIncomeTaxCents = Math.max(
    estimatedAnnualIncomeTaxCents - incomeTaxPaymentsCents,
    0
  );

  const llcTotalObligationCents =
    llcFee?.totalLlcObligationCents ?? 0;
  const llcRemainingCents = Math.max(
    llcTotalObligationCents - llcFeePaymentsCents,
    0
  );

  // ---------------------------------------------------------------------------
  // Basic styles (inline so we avoid extra CSS files)

  const pageStyle: React.CSSProperties = {
    padding: "1.5rem",
    maxWidth: 900,
    margin: "0 auto",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
    color: "#111827",
  };

  const cardStyle: React.CSSProperties = {
    borderRadius: 8,
    border: "1px solid #e5e7eb",
    padding: "1rem 1.25rem",
    marginBottom: "1.25rem",
    background: "#ffffff",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  };

  const sectionTitleStyle: React.CSSProperties = {
    fontSize: "1rem",
    fontWeight: 600,
    marginBottom: "0.75rem",
    color: "#111827",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.8rem",
    fontWeight: 500,
    color: "#4b5563",
    marginBottom: 4,
  };

  const inputStyle: React.CSSProperties = {
    borderRadius: 6,
    border: "1px solid #d1d5db",
    padding: "0.25rem 0.5rem",
    fontSize: "0.85rem",
    minWidth: 0,
  };

  const buttonStyle: React.CSSProperties = {
    borderRadius: 999,
    border: "none",
    padding: "0.4rem 0.9rem",
    fontSize: "0.85rem",
    fontWeight: 600,
    cursor: "pointer",
    background: "#f59e0b",
    color: "#111827",
  };

  // ---------------------------------------------------------------------------

  return (
    <div style={pageStyle}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Tax Tracker</h1>
      <p
        style={{
          fontSize: "0.9rem",
          color: "#4b5563",
          marginBottom: "1.25rem",
        }}
      >
        Track sales tax, income & deductions, estimated tax, LLC fees, and
        recorded payments. Numbers are based on your posted orders and journal
        entries in the LuvBricks backend.
      </p>

      {/* Filters -------------------------------------------------------------- */}
      <form
        onSubmit={handleRefresh}
        style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem" }}
      >
        <div>
          <label style={labelStyle}>Tax year</label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value) || currentYear)}
            style={{ ...inputStyle, width: 100 }}
          />
        </div>

        <div>
          <label style={labelStyle}>From</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>To</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div style={{ alignSelf: "flex-end" }}>
          <button type="submit" style={buttonStyle} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
      </form>

      {error && (
        <div
          style={{
            color: "#b91c1c",
            fontSize: "0.9rem",
            marginBottom: "1rem",
          }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Sales tax summary ---------------------------------------------------- */}
      <div style={cardStyle}>
        <h2 style={sectionTitleStyle}>Sales tax summary (selected period)</h2>

        {summary ? (
          <div style={{ fontSize: "0.9rem", color: "#374151" }}>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Taxable sales:&nbsp;</span>
              <Money cents={summary.taxableSalesCents} />
            </div>

            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Sales tax owed:&nbsp;</span>
              <Money cents={summary.salesTaxOwedCents} />
            </div>

            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>
                Payments recorded (this year):&nbsp;
              </span>
              <Money cents={summary.salesTaxPaymentsCents} />
            </div>

            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Net sales tax due:&nbsp;</span>
              <Money cents={netSalesTaxDueCents ?? 0} />
            </div>

            {summary.effectiveTaxRate != null && (
              <div
                style={{ marginTop: 4, fontSize: "0.8rem", color: "#6b7280" }}
              >
                Effective rate:{" "}
                <strong>
                  {(summary.effectiveTaxRate * 100).toFixed(2)}%
                </strong>
              </div>
            )}
          </div>
        ) : (
          <div style={{ fontSize: "0.9rem", color: "#6b7280" }}>
            No sales tax activity in this period yet.
          </div>
        )}
      </div>

      {/* Income & deductions snapshot ---------------------------------------- */}
      <div style={cardStyle}>
        <h2 style={sectionTitleStyle}>
          Income &amp; deductions snapshot ({year})
        </h2>

        {income ? (
          <div style={{ fontSize: "0.9rem", color: "#374151" }}>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Revenue:&nbsp;</span>
              <Money cents={income.revenueCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Cost of goods sold:&nbsp;</span>
              <Money cents={income.cogsCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Operating expenses:&nbsp;</span>
              <Money cents={income.operatingExpenseCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Other expenses:&nbsp;</span>
              <Money cents={income.otherExpenseCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>
                Total deductible expenses:&nbsp;
              </span>
              <Money cents={deductibleExpenseCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Net profit:&nbsp;</span>
              <Money cents={netProfitCents} />
            </div>
          </div>
        ) : (
          <div style={{ fontSize: "0.9rem", color: "#6b7280" }}>
            No income snapshot is available for this year yet.
          </div>
        )}
      </div>

      {/* Estimated tax calculator -------------------------------------------- */}
      <div style={cardStyle}>
        <h2 style={sectionTitleStyle}>Estimated income tax calculator</h2>

        <div style={{ fontSize: "0.9rem", color: "#374151" }}>
          <div style={{ marginBottom: 4 }}>
            <span style={{ color: "#6b7280" }}>
              Net profit (from books):&nbsp;
            </span>
            <Money cents={netProfitCents} />
          </div>

          <div style={{ marginBottom: 8 }}>
            <label
              style={{
                ...labelStyle,
                display: "inline-block",
                marginRight: 8,
              }}
            >
              Estimated blended tax rate (%)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              step={0.1}
              value={estimatedRatePercent}
              onChange={(e) =>
                setEstimatedRatePercent(Number(e.target.value) || 0)
              }
              style={{ ...inputStyle, width: 80 }}
            />
          </div>

          <div style={{ marginBottom: 4 }}>
            <span style={{ color: "#6b7280" }}>
              Estimated annual income tax:&nbsp;
            </span>
            <Money cents={estimatedAnnualIncomeTaxCents} />
          </div>

          <div style={{ marginBottom: 4 }}>
            <span style={{ color: "#6b7280" }}>
              Estimated quarterly payment:&nbsp;
            </span>
            <Money cents={estimatedQuarterlyPaymentCents} />
          </div>

          <div style={{ marginBottom: 4 }}>
            <span style={{ color: "#6b7280" }}>
              Estimated payments recorded ({year}):&nbsp;
            </span>
            <Money cents={incomeTaxPaymentsCents} />
          </div>

          <div style={{ marginBottom: 4 }}>
            <span style={{ color: "#6b7280" }}>
              Estimated remaining for the year:&nbsp;
            </span>
            <Money cents={estimatedRemainingIncomeTaxCents} />
          </div>

          <div style={{ marginTop: 4, fontSize: "0.8rem", color: "#6b7280" }}>
            This is a rough planning tool only. Always confirm amounts with your
            CPA or tax professional.
          </div>
        </div>
      </div>

      {/* LLC fee tracker & deadline ------------------------------------------ */}
      <div style={cardStyle}>
        <h2 style={sectionTitleStyle}>LLC fee tracker &amp; deadline ({year})</h2>

        {llcFee ? (
          <div style={{ fontSize: "0.9rem", color: "#374151" }}>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>Gross receipts:&nbsp;</span>
              <Money cents={llcFee.grossReceiptsCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>
                Base CA annual LLC tax:&nbsp;
              </span>
              <Money cents={llcFee.annualTaxCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>
                Additional LLC fee (tiered):&nbsp;
              </span>
              <Money cents={llcFee.additionalFeeCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>
                Total LLC obligation:&nbsp;
              </span>
              <Money cents={llcTotalObligationCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>
                LLC fee payments recorded ({year}):&nbsp;
              </span>
              <Money cents={llcFeePaymentsCents} />
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#6b7280" }}>
                Estimated remaining balance:&nbsp;
              </span>
              <Money cents={llcRemainingCents} />
            </div>
            {llcFee.nextPaymentDueIso && (
              <div
                style={{ marginTop: 4, fontSize: "0.8rem", color: "#6b7280" }}
              >
                Next payment approximately due:{" "}
                <strong>{llcFee.nextPaymentDueIso.slice(0, 10)}</strong>
              </div>
            )}
          </div>
        ) : (
          <div style={{ fontSize: "0.9rem", color: "#6b7280" }}>
            LLC fee data is not available for this year yet.
          </div>
        )}
      </div>

      {/* Payments table ------------------------------------------------------- */}
      <div style={cardStyle}>
        <h2 style={sectionTitleStyle}>Recorded tax payments ({year})</h2>

        {payments.length === 0 ? (
          <div style={{ fontSize: "0.9rem", color: "#6b7280" }}>
            No tax payments have been recorded for this year yet.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.85rem",
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.35rem 0.5rem",
                      borderBottom: "1px solid #e5e7eb",
                    }}
                  >
                    Paid
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.35rem 0.5rem",
                      borderBottom: "1px solid #e5e7eb",
                    }}
                  >
                    Type
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.35rem 0.5rem",
                      borderBottom: "1px solid #e5e7eb",
                    }}
                  >
                    Period
                  </th>
                  <th
                    style={{
                      textAlign: "right",
                      padding: "0.35rem 0.5rem",
                      borderBottom: "1px solid #e5e7eb",
                    }}
                  >
                    Amount
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.35rem 0.5rem",
                      borderBottom: "1px solid #e5e7eb",
                    }}
                  >
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ padding: "0.35rem 0.5rem" }}>
                      {p.paidAtIso.slice(0, 10)}
                    </td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{p.type}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{p.periodKey}</td>
                    <td
                      style={{
                        padding: "0.35rem 0.5rem",
                        textAlign: "right",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <Money cents={p.amountCents} />
                    </td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>
                      {p.notes ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record payment form -------------------------------------------------- */}
      <div style={cardStyle}>
        <h2 style={sectionTitleStyle}>Record a tax payment</h2>

        <form
          onSubmit={handleRecordPayment}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: "0.75rem",
            alignItems: "flex-end",
          }}
        >
          <div>
            <label style={labelStyle}>Type</label>
            <select
              value={form.type}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  type: e.target.value as TaxPaymentType,
                }))
              }
              style={inputStyle}
            >
              <option value="SALES_TAX">Sales tax</option>
              <option value="ESTIMATED_INCOME_TAX">Estimated income tax</option>
              <option value="LLC_FEE">CA LLC fee</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>Period key</label>
            <input
              type="text"
              placeholder="e.g. 2025-Q1, 2025-03"
              value={form.periodKey}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, periodKey: e.target.value }))
              }
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Amount (USD)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amountDollars}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, amountDollars: e.target.value }))
              }
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Paid date</label>
            <input
              type="date"
              value={form.paidAt}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, paidAt: e.target.value }))
              }
              style={inputStyle}
            />
          </div>

          <div style={{ gridColumn: "span 3" }}>
            <label style={labelStyle}>Notes (optional)</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              style={inputStyle}
            />
          </div>

          <div>
            <button type="submit" style={buttonStyle} disabled={loading}>
              Save payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaxTrackerPage;

