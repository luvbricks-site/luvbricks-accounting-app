// src/pages/ProfitAndLossPage.tsx
import React, { useEffect, useState } from "react";
import { formatCents } from "../utils/money";
import { fetchProfitAndLoss } from "../api/accounting";
import type { ProfitAndLossResponse } from "../api/accounting";

function Money({ cents }: { cents: number }) {
  const valueStyle: React.CSSProperties = {
    color: cents >= 0 ? "#059669" : "#b91c1c",
    fontWeight: 600,
  };

  return <span style={valueStyle}>{formatCents(cents)}</span>;
}

function formatPeriodDate(value: string | null): string {
  if (!value) return "All time";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString();
}

export default function ProfitAndLossPage() {
  const [data, setData] = useState<ProfitAndLossResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fromInput, setFromInput] = useState<string>("");
  const [toInput, setToInput] = useState<string>("");

  const pageStyle: React.CSSProperties = {
    padding: "1.5rem 0",
    maxWidth: 900,
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: "1.25rem 1.5rem",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.06)",
    border: "1px solid #e5e7eb",
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetchProfitAndLoss({
        from: fromInput || undefined,
        to: toInput || undefined,
      });
      setData(resp);
    } catch (err) {
      console.error(err);
      setError("Failed to load profit & loss.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // initial load with no filters
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={pageStyle}>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: 4 }}>
          Profit &amp; Loss
        </h1>
        <p style={{ fontSize: "0.9rem", color: "#6b7280" }}>
          Summary of revenue, COGS, expenses and profit for the selected period.
        </p>
      </header>

      {/* Filters */}
      <section
        style={{
          display: "flex",
          gap: "0.75rem",
          alignItems: "flex-end",
          marginBottom: "1rem",
        }}
      >
        <div>
          <label
            htmlFor="pnl-from"
            style={{ display: "block", fontSize: "0.8rem", marginBottom: 4 }}
          >
            From
          </label>
          <input
            id="pnl-from"
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="pnl-to"
            style={{ display: "block", fontSize: "0.8rem", marginBottom: 4 }}
          >
            To
          </label>
          <input
            id="pnl-to"
            type="date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={load}
          style={{
            padding: "0.45rem 0.9rem",
            borderRadius: 6,
            border: "none",
            backgroundColor: "#111827",
            color: "#f9fafb",
            fontSize: "0.85rem",
            cursor: "pointer",
          }}
        >
          Apply
        </button>
      </section>

      {loading && <div>Loading profit &amp; loss…</div>}
      {error && (
        <div style={{ color: "#b91c1c", marginTop: "0.5rem" }}>Error: {error}</div>
      )}
      {!loading && !error && data && (
        <>
          <div style={{ fontSize: "0.85rem", color: "#6b7280", marginBottom: 8 }}>
            Period:{" "}
            <strong>
              {formatPeriodDate(data.period.from)} –{" "}
              {formatPeriodDate(data.period.to)}
            </strong>
          </div>

          <div style={cardStyle}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.9rem",
              }}
            >
              <tbody>
                <tr>
                  <td>Revenue</td>
                  <td style={{ textAlign: "right" }}>
                    <Money cents={data.totals.revenueCents} />
                  </td>
                </tr>
                <tr>
                  <td>Cost of Goods Sold</td>
                  <td style={{ textAlign: "right" }}>
                    <Money cents={data.totals.cogsCents} />
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600, paddingTop: "0.25rem" }}>
                    Gross Profit
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      fontWeight: 600,
                      paddingTop: "0.25rem",
                    }}
                  >
                    <Money cents={data.totals.grossProfitCents} />
                  </td>
                </tr>
                <tr>
                  <td style={{ paddingTop: "0.75rem" }}>Operating Expenses</td>
                  <td style={{ textAlign: "right", paddingTop: "0.75rem" }}>
                    <Money cents={data.totals.operatingExpenseCents} />
                  </td>
                </tr>
                <tr>
                  <td>Other Expenses</td>
                  <td style={{ textAlign: "right" }}>
                    <Money cents={data.totals.otherExpenseCents} />
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700, paddingTop: "0.75rem" }}>
                    Net Profit
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      fontWeight: 700,
                      paddingTop: "0.75rem",
                    }}
                  >
                    <Money cents={data.totals.netProfitCents} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

