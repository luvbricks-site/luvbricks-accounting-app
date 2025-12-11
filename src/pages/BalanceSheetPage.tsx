// src/pages/BalanceSheetPage.tsx
import React, { useEffect, useState } from "react";
import { formatCents } from "../utils/money";
import { fetchBalanceSheet } from "../api/accounting";
import type {
  BalanceSheetResponse,
  BalanceSheetRow,
} from "../api/accounting";

function Money({ cents }: { cents: number }) {
  const style: React.CSSProperties = {
    color: cents >= 0 ? "#111827" : "#b91c1c",
    fontWeight: 500,
  };
  return <span style={style}>{formatCents(cents)}</span>;
}

type SectionProps = {
  title: string;
  rows: BalanceSheetRow[];
  totalCents: number;
};

function SectionTable({ title, rows, totalCents }: SectionProps) {
  return (
    <section style={{ marginBottom: "1.5rem" }}>
      <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.35rem" }}>
        {title}
      </h2>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "0.85rem",
        }}
      >
        <tbody>
          {rows.map((row) => (
            <tr key={row.code}>
              <td
                style={{
                  padding: "0.2rem 0.25rem",
                  whiteSpace: "nowrap",
                  opacity: 0.7,
                }}
              >
                {row.code}
              </td>
              <td style={{ padding: "0.2rem 0.25rem" }}>{row.name}</td>
              <td
                style={{
                  padding: "0.2rem 0.25rem",
                  textAlign: "right",
                  whiteSpace: "nowrap",
                }}
              >
                <Money cents={row.balanceCents} />
              </td>
            </tr>
          ))}
          <tr>
            <td />
            <td
              style={{
                paddingTop: "0.4rem",
                fontWeight: 600,
              }}
            >
              Total
            </td>
            <td
              style={{
                textAlign: "right",
                paddingTop: "0.4rem",
                fontWeight: 600,
              }}
            >
              <Money cents={totalCents} />
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

export default function BalanceSheetPage() {
  const [data, setData] = useState<BalanceSheetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [asOfInput, setAsOfInput] = useState<string>("");

  const pageStyle: React.CSSProperties = {
    padding: "1.5rem 0",
    maxWidth: 1000,
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetchBalanceSheet(asOfInput || undefined);
      setData(resp);
    } catch (err) {
      console.error(err);
      setError("Failed to load balance sheet.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const headerRowStyle: React.CSSProperties = {
    display: "flex",
    gap: "2rem",
    alignItems: "flex-end",
    marginBottom: "1rem",
  };

  return (
    <div style={pageStyle}>
      <header style={{ marginBottom: "1rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: 4 }}>
          Balance Sheet
        </h1>
        <p style={{ fontSize: "0.9rem", color: "#6b7280" }}>
          Snapshot of assets, liabilities and equity as of a given date.
        </p>
      </header>

      <div style={headerRowStyle}>
        <div style={{ fontSize: "0.85rem", color: "#6b7280" }}>
          As of:{" "}
          <strong>
            {data
              ? new Date(data.asOf).toLocaleDateString()
              : "loading…"}
          </strong>
        </div>
        <div>
          <label
            htmlFor="bs-asof"
            style={{ display: "block", fontSize: "0.8rem", marginBottom: 4 }}
          >
            Change as-of date
          </label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              id="bs-asof"
              type="date"
              value={asOfInput}
              onChange={(e) => setAsOfInput(e.target.value)}
            />
            <button
              type="button"
              onClick={load}
              style={{
                padding: "0.35rem 0.75rem",
                borderRadius: 6,
                border: "none",
                backgroundColor: "#111827",
                color: "#f9fafb",
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      {loading && <div>Loading balance sheet…</div>}
      {error && (
        <div style={{ color: "#b91c1c", marginTop: "0.5rem" }}>Error: {error}</div>
      )}
      {!loading && !error && data && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "2rem",
              marginTop: "0.5rem",
            }}
          >
            <SectionTable
              title="Assets"
              rows={data.sections.assets}
              totalCents={data.totals.assetsCents}
            />
            <div>
              <SectionTable
                title="Liabilities"
                rows={data.sections.liabilities}
                totalCents={data.totals.liabilitiesCents}
              />
              <SectionTable
                title="Equity"
                rows={data.sections.equity}
                totalCents={data.totals.equityCents}
              />
            </div>
          </div>

          {/* Equation check */}
          <div
            style={{
              marginTop: "1rem",
              fontSize: "0.85rem",
              color: "#6b7280",
            }}
          >
            {(() => {
              const { assetsCents, liabilitiesCents, equityCents } = data.totals;
              const diff = assetsCents - (liabilitiesCents + equityCents);

              if (Math.abs(diff) < 5) {
                return (
                  <span>
                    ✅ Assets ≈ Liabilities + Equity (off by {formatCents(diff)})
                  </span>
                );
              }
              return (
                <span style={{ color: "#b91c1c" }}>
                  ⚠️ Balance sheet is off by {formatCents(diff)} (Assets – (Liabilities + Equity)).
                </span>
              );
            })()}
          </div>
        </>
      )}
    </div>
  );
}

