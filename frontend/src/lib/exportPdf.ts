import { jsPDF } from "jspdf";
import type { AlertsResponse, Forecast, UpcomingCashEvents } from "../api/client";

export interface CashFlowSummaryInput {
  forecast: Forecast;
  alerts: AlertsResponse;
  upcoming?: UpcomingCashEvents | null;
  businessName?: string;
}

export function downloadCashFlowSummaryPdf(input: CashFlowSummaryInput): void {
  const { forecast, alerts, upcoming, businessName = "Flowcast" } = input;
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const margin = 48;
  let y = margin;
  const lineHeight = 16;
  const pageWidth = doc.internal.pageSize.getWidth();

  const addLine = (text: string, size = 11, bold = false) => {
    doc.setFontSize(size);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
    for (const line of lines) {
      if (y > doc.internal.pageSize.getHeight() - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += lineHeight;
    }
  };

  addLine("Cash Flow Summary", 20, true);
  addLine(businessName, 12);
  addLine(`Generated ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}`, 10);
  y += 8;

  addLine("Overview", 14, true);
  addLine(`Current balance: $${forecast.current_balance.toLocaleString()}`);
  addLine(`Income (30d): $${forecast.income_30d.toLocaleString()}`);
  addLine(`Expenses (30d): $${forecast.expenses_30d.toLocaleString()}`);
  addLine(`Runway: ${forecast.projected_runway_days} days at current burn`);
  addLine(`Cash flow risk: ${alerts.overall_risk.toUpperCase()}`);
  addLine(`Alert threshold: $${alerts.threshold.toLocaleString()}`);
  y += 8;

  const minBal = forecast.forecast.reduce(
    (min, p) => (p.balance < min.balance ? p : min),
    forecast.forecast[0]
  );
  addLine("90-day forecast", 14, true);
  addLine(
    `Projected minimum: $${minBal.balance.toLocaleString()} on ${new Date(minBal.date + "T12:00:00").toLocaleDateString("en-US")}`
  );
  addLine(`Forecast model: ${forecast.model}`);
  y += 8;

  if (alerts.alerts.length > 0) {
    addLine("Active alerts", 14, true);
    for (const a of alerts.alerts.slice(0, 5)) {
      addLine(`• [${a.risk_level}] ${a.message}`);
    }
    y += 8;
  }

  if (upcoming && upcoming.events.length > 0) {
    addLine(`Upcoming cash events (next ${upcoming.horizon_days} days)`, 14, true);
    addLine(
      `Projected net: $${upcoming.net_projected.toLocaleString()} (in $${upcoming.total_projected_income.toLocaleString()} / out $${upcoming.total_projected_expenses.toLocaleString()})`
    );
    for (const e of upcoming.events.slice(0, 12)) {
      const sign = e.is_income ? "+" : "−";
      addLine(
        `• ${e.date} — ${e.merchant_name} (${e.category}): ${sign}$${Math.abs(e.amount).toLocaleString()}`
      );
    }
    if (upcoming.events.length > 12) {
      addLine(`… and ${upcoming.events.length - 12} more events`);
    }
  }

  y += 16;
  addLine("— Flowcast · flowcast.demo", 9);

  doc.save(`flowcast-summary-${new Date().toISOString().slice(0, 10)}.pdf`);
}
