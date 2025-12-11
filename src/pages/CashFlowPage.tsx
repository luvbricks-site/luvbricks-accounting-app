// src/pages/CashFlowPage.tsx
import React, { useEffect, useState } from "react";
import { fetchCashFlow } from "../api/cashFlow";
import type {
  CashFlowBucketSummary,
  CashFlowResponse,
} from "../api/cashFlow";
import { formatCents } from "../utils/money";

type BucketTableProps = {
  title: string;
  bucket: CashFlowBucketSummary;
};

function Money({ cents }: { cents: number }) {
  const style: React.CSSProperties = {
    color: cents >= 0 ? "#059669" : "#b91c1c",
    fontWeight: 500,
  };
  return <span style={style}>{formatCents(cents)}</span>;
}

function BucketTable({ title, bucket }: BucketTableProps) {
  // Always work with a non-undefined array
  const accounts = bucket.accounts ?? [];

  // If there’s truly no activity, don’t render an empty table
  const hasActivity =
    accounts.length > 0 ||
    bucket.inflowCents !== 0 ||
    bucket.outflowCents !== 0;

  if (!hasActivity) {
    return null;
  }

  return (
    <section style={{ marginTop: "2rem" }}>
      <h2 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>{title}</h2>

      <div
        style={{
          fontSize: "0.85rem",
          marginBottom: "0.75rem",
        }}
      >
        <div>
          Inflow: <Money cents={bucket.inflowCents} /> &nbsp; Outflow:{" "}
          <Money cents={bucket.outflowCents} />
        </div>
        <div>
          Net:{" "}
          <span
            style={{
              color: bucket.netCents >= 0 ? "#16a34a" : "#dc2626",
              fontWeight: 600,
            }}
          >
            <Money cents={bucket.netCents} />
          </span>
        </div>
      </div>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "0.9rem",
        }}
      >
        <thead>
          <tr>
            <th
              style={{
                textAlign: "left",
                padding: "0.4rem 0.5rem",
                borderBottom: "1px solid #ddd",
              }}
            >
              Account
            </th>
            <th
              style={{
                textAlign: "right",
                padding: "0.4rem 0.5rem",
                borderBottom: "1px solid #ddd",
              }}
            >
              Inflow
            </th>
            <th
              style={{
                textAlign: "right",
                padding: "0.4rem 0.5rem",
                borderBottom: "1px solid #ddd",
              }}
            >
              Outflow
            </th>
            <th
              style={{
                textAlign: "right",
                padding: "0.4rem 0.5rem",
                borderBottom: "1px solid #ddd",
              }}
            >
              Net
            </th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((acct) => (
            <tr key={acct.code}>
              <td style={{ padding: "0.35rem 0.5rem" }}>
                <span style={{ opacity: 0.7, marginRight: "0.4rem" }}>
                  {acct.code}
                </span>
                {acct.name}
              </td>
              <td
                style={{
                  padding: "0.35rem 0.5rem",
                  textAlign: "right",
                  whiteSpace: "nowrap",
                }}
              >
                <Money cents={acct.inflowCents} />
              </td>
              <td
                style={{
                  padding: "0.35rem 0.5rem",
                  textAlign: "right",
                  whiteSpace: "nowrap",
                }}
              >
                <Money cents={acct.outflowCents} />
              </td>
              <td
                style={{
                  padding: "0.35rem 0.5rem",
                  textAlign: "right",
                  whiteSpace: "nowrap",
                }}
              >
                <Money cents={acct.netCents} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const emptyBucket: CashFlowBucketSummary = {
  inflowCents: 0,
  outflowCents: 0,
  netCents: 0,
  accounts: [],
};

export default function CashFlowPage() {
  const [data, setData] = useState<CashFlowResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const json = await fetchCashFlow();
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        console.error("Failed to load cash-flow statement", err);
        if (!cancelled) {
          setError("Failed to load cash-flow statement");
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
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    color: "#111827",
  };

  if (loading) {
    return <div style={pageStyle}>Loading cash flow…</div>;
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

  const {
    operating = emptyBucket,
    investing = emptyBucket,
    financing = emptyBucket,
  } = data;

  return (
    <div style={pageStyle}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.75rem" }}>
        Cash Flow
      </h1>
      <p
        style={{
          fontSize: "0.9rem",
          color: "#6b7280",
          marginBottom: "1.25rem",
        }}
      >
        Detailed view of operating, investing, and financing cash movement.
      </p>

      <BucketTable title="Operating" bucket={operating} />
      <BucketTable title="Investing" bucket={investing} />
      <BucketTable title="Financing" bucket={financing} />
    </div>
  );
}
