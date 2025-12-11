// src/pages/CashFlowPreviewPage.tsx
import React, { useEffect, useState } from "react";
import { fetchCashFlowPreview } from "../api/cashFlow";
import type {
  CashFlowPreviewResponse,
  CashFlowBucketSummary,
} from "../api/cashFlow";
import { formatCents } from "../utils/money";

type BucketTableProps = {
  title: string;
  bucket: CashFlowBucketSummary;
};

function BucketTable({ title, bucket }: BucketTableProps) {
  return (
    <section style={{ marginTop: "2rem" }}>
      <h2 style={{ fontSize: "1.2rem", marginBottom: "0.5rem" }}>{title}</h2>

      <div
        style={{
          display: "flex",
          gap: "1rem",
          marginBottom: "0.5rem",
          fontSize: "0.9rem",
        }}
      >
        <div>Inflow: {formatCents(bucket.inflowCents)}</div>
        <div>Outflow: {formatCents(bucket.outflowCents)}</div>
      </div>

      <div>
        Net:{" "}
        <span
          style={{
            color: bucket.netCents >= 0 ? "#1a7f37" : "#c0392b",
            fontWeight: 600,
          }}
        >
          {formatCents(bucket.netCents)}
        </span>
      </div>
    </section>
  );
}

const emptyBucket: CashFlowBucketSummary = {
  inflowCents: 0,
  outflowCents: 0,
  netCents: 0,
  accounts: [],
};

export default function CashFlowPreviewPage() {
  const [data, setData] = useState<CashFlowPreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetchCashFlowPreview();
        if (!cancelled) {
          setData(response);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load cash-flow preview", err);
          setError("Failed to load cash-flow preview");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const pageStyle: React.CSSProperties = {
    padding: "1.5rem 2rem",
    fontFamily:
      "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    color: "#111827",
  };

  if (loading) {
    return <div style={pageStyle}>Loading cash flow preview…</div>;
  }

  if (error) {
    return (
      <div style={pageStyle}>
        <strong>Error:</strong> {error}
      </div>
    );
  }

  if (!data) {
    return <div style={pageStyle}>No cash-flow data yet.</div>;
  }

  const operating = data.operating ?? emptyBucket;
  const investing = data.investing ?? emptyBucket;
  const financing = data.financing ?? emptyBucket;

  return (
    <div style={pageStyle}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.75rem" }}>
        Cash Flow Preview
      </h1>

      <div
        style={{ fontSize: "0.9rem", color: "#4b5563", marginBottom: "1rem" }}
      >
        Quick snapshot of operating / investing / financing cash movement from
        your journal so far.
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr",
          gap: "1.5rem",
        }}
      >
        <BucketTable title="Operating" bucket={operating} />
        <BucketTable title="Investing" bucket={investing} />
        <BucketTable title="Financing" bucket={financing} />
      </div>
    </div>
  );
}
