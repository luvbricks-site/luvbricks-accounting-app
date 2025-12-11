// src/pages/HomePage.tsx
import React, { useEffect, useState } from "react";
import { formatCents } from "../utils/money";
import {
  fetchProfitAndLoss,
  fetchBalanceSheet,
} from "../api/accounting";
import type {
  ProfitAndLossResponse,
  BalanceSheetResponse,
} from "../api/accounting";
import { fetchCashFlowPreview } from "../api/cashFlow";
import type { CashFlowPreviewResponse } from "../api/cashFlow";

type DashboardData = {
  pnl: ProfitAndLossResponse;
  balance: BalanceSheetResponse;
  cash: CashFlowPreviewResponse;
};

function Stat({
  label,
  valueCents,
}: {
  label: string;
  valueCents: number;
}) {
  const style: React.CSSProperties = {
    fontSize: "1rem",
    fontWeight: 600,
    color: valueCents >= 0 ? "#059669" : "#b91c1c",
  };
  return (
    <div>
      <div style={{ fontSize: "0.8rem", color: "#6b7280" }}>{label}</div>
      <div style={style}>{formatCents(valueCents)}</div>
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageStyle: React.CSSProperties = {
    padding: "1.5rem 0",
    maxWidth: 1000,
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: "1.25rem 1.5rem",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.06)",
    border: "1px solid #e5e7eb",
  };

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [pnl, balance, cash] = await Promise.all([
          fetchProfitAndLoss(),
          fetchBalanceSheet(),
          fetchCashFlowPreview(),
        ]);
        if (!cancelled) setData({ pnl, balance, cash });
      } catch (err) {
        console.error(err);
        if (!cancelled) setError("Failed to load dashboard data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div style={pageStyle}>
      <header style={{ marginBottom: "1.25rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: 4 }}>
          Overview
        </h1>
        <p style={{ fontSize: "0.9rem", color: "#6b7280" }}>
          Quick snapshot of profitability, balance sheet and cash flow from your
          LuvBricks backend.
        </p>
      </header>

      {loading && <div>Loading overview…</div>}
      {error && (
        <div style={{ color: "#b91c1c", marginTop: "0.5rem" }}>Error: {error}</div>
      )}
      {!loading && !error && data && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "1rem",
          }}
        >
          {/* P&L card */}
          <div style={cardStyle}>
            <h2
              style={{
                fontSize: "0.95rem",
                fontWeight: 600,
                marginBottom: "0.35rem",
              }}
            >
              Profitability
            </h2>
            <p style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: 8 }}>
              Full period in journal.
            </p>
            <Stat label="Revenue" valueCents={data.pnl.totals.revenueCents} />
            <div style={{ height: 8 }} />
            <Stat label="Gross Profit" valueCents={data.pnl.totals.grossProfitCents} />
            <div style={{ height: 8 }} />
            <Stat label="Net Profit" valueCents={data.pnl.totals.netProfitCents} />
          </div>

          {/* Balance sheet card */}
          <div style={cardStyle}>
            <h2
              style={{
                fontSize: "0.95rem",
                fontWeight: 600,
                marginBottom: "0.35rem",
              }}
            >
              Balance Sheet
            </h2>
            <p style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: 8 }}>
              As of{" "}
              {new Date(data.balance.asOf).toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
            <Stat label="Assets" valueCents={data.balance.totals.assetsCents} />
            <div style={{ height: 8 }} />
            <Stat
              label="Liabilities"
              valueCents={data.balance.totals.liabilitiesCents}
            />
            <div style={{ height: 8 }} />
            <Stat label="Equity" valueCents={data.balance.totals.equityCents} />
          </div>

          {/* Cash flow card */}
          <div style={cardStyle}>
            <h2
              style={{
                fontSize: "0.95rem",
                fontWeight: 600,
                marginBottom: "0.35rem",
              }}
            >
              Cash Flow
            </h2>
            <p style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: 8 }}>
              Net movement by activity type.
            </p>
            <Stat
              label="Operating"
              valueCents={data.cash?.operating?.netCents ?? 0}
           />

            <Stat
              label="Investing"
              valueCents={data.cash?.investing?.netCents ?? 0}
           />

            <Stat
              label="Financing"
              valueCents={data.cash?.financing?.netCents ?? 0}
            />

          </div>
        </div>
      )}
    </div>
  );
}

