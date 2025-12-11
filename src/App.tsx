// src/App.tsx
import React, { useState } from "react";
import HomePage from "./pages/HomePage";
import ProfitAndLossPage from "./pages/ProfitAndLossPage";
import BalanceSheetPage from "./pages/BalanceSheetPage";
import CashFlowPreviewPage from "./pages/CashFlowPreviewPage";
import CashFlowPage from "./pages/CashFlowPage";
import TaxTrackerPage from "./pages/TaxTrackerPage";


type TabId =
  | "home"
  | "pnl"
  | "balance"
  | "cashPreview"
  | "cashDetail"
  | "tax";

type TabDef = {
  id: TabId;
  label: string;
  subtitle?: string;
};

const TABS: TabDef[] = [
  { id: "home", label: "Home", subtitle: "Dashboard" },
  { id: "pnl", label: "P&L", subtitle: "Profit & Loss" },
  { id: "balance", label: "Balance Sheet" },
  { id: "cashPreview", label: "Cash Flow Preview" },
  { id: "cashDetail", label: "Cash Flow Detail" },
  { id: "tax", label: "Tax Tracker" },
];

function renderTab(tab: TabId) {
  switch (tab) {
    case "home":
      return <HomePage />;
    case "pnl":
      return <ProfitAndLossPage />;
    case "balance":
      return <BalanceSheetPage />;
    case "cashPreview":
      return <CashFlowPreviewPage />;
    case "cashDetail":
      return <CashFlowPage />;
    default:
      return <HomePage />;
    case "tax":
      return <TaxTrackerPage />;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("cashPreview");

  const shellStyle: React.CSSProperties = {
    display: "flex",
    minHeight: "100vh",
    fontFamily:
      "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    color: "#111827",
    backgroundColor: "#f9fafb",
  };

  const sidebarStyle: React.CSSProperties = {
    width: 220,
    padding: "1.5rem 1rem",
    borderRight: "1px solid #e5e7eb",
    backgroundColor: "#ffffff",
  };

  const mainStyle: React.CSSProperties = {
    flex: 1,
    padding: "1.5rem 2.5rem",
    overflow: "auto",
  };

  const appTitleStyle: React.CSSProperties = {
    fontSize: "1.1rem",
    fontWeight: 700,
    marginBottom: "0.5rem",
  };

  const tabButtonStyle = (active: boolean): React.CSSProperties => ({
    display: "block",
    width: "100%",
    textAlign: "left",
    padding: "0.55rem 0.75rem",
    marginBottom: "0.25rem",
    borderRadius: 6,
    border: "none",
    cursor: "pointer",
    backgroundColor: active ? "#111827" : "transparent",
    color: active ? "#f9fafb" : "#111827",
    fontSize: "0.9rem",
  });

  const tabSubtitleStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.75rem",
    opacity: 0.75,
  };

  return (
    <div style={shellStyle}>
      {/* Left nav */}
      <aside style={sidebarStyle}>
        <div style={appTitleStyle}>LuvBricks Accounting</div>
        <div style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: 12 }}>
          Local desktop console (read-only to your API).
        </div>

        <nav>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              style={tabButtonStyle(activeTab === tab.id)}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {tab.subtitle && (
                <span style={tabSubtitleStyle}>{tab.subtitle}</span>
              )}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <main style={mainStyle}>{renderTab(activeTab)}</main>
    </div>
  );
}

