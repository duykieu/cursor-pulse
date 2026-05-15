import * as vscode from "vscode";
import { AnalyticsClient } from "./analyticsClient";
import { DauRow, DateRange, LeaderboardData, ModelUsageRow, UsageRow } from "./types";

type DashboardPayload = {
  range: DateRange;
  requestInfo: {
    completedAt: string;
    durationMs: number;
    endpointCount: number;
  };
  dau: DauRow[];
  tabs: UsageRow[];
  agentEdits: UsageRow[];
  models: ModelUsageRow[];
  leaderboard: LeaderboardData;
};

export class DashboardPanel {
  private readonly panel: vscode.WebviewPanel;
  private readonly client: AnalyticsClient;

  constructor(context: vscode.ExtensionContext, client: AnalyticsClient) {
    this.client = client;
    this.panel = vscode.window.createWebviewPanel(
      "cursorPulseDashboard",
      "Cursor Pulse Dashboard",
      vscode.ViewColumn.One,
      { enableScripts: true, retainContextWhenHidden: true },
    );

    this.panel.webview.html = this.getHtml(this.panel.webview);

    this.panel.webview.onDidReceiveMessage(
      async (message) => {
        if (message.type === "refresh") {
          await this.refresh({
            startDate: String(message.startDate ?? "7d"),
            endDate: String(message.endDate ?? "today"),
          });
        }
      },
      undefined,
      context.subscriptions,
    );

    const defaultRange = this.client.getDefaultRange();
    void this.refresh(defaultRange);
  }

  async refresh(range: DateRange): Promise<void> {
    const requestStartedAt = Date.now();
    this.panel.webview.postMessage({ type: "loading" });
    try {
      const [dau, tabs, agentEdits, models, leaderboard] = await Promise.all([
        this.client.fetchMetric("dau", range),
        this.client.fetchMetric("tabs", range),
        this.client.fetchMetric("agent-edits", range),
        this.client.fetchMetric("models", range),
        this.client.fetchMetric("leaderboard", range),
      ]);

      const payload: DashboardPayload = {
        range,
        requestInfo: {
          completedAt: new Date().toISOString(),
          durationMs: Date.now() - requestStartedAt,
          endpointCount: 5,
        },
        dau: dau.data,
        tabs: tabs.data,
        agentEdits: agentEdits.data,
        models: models.data,
        leaderboard: leaderboard.data,
      };

      this.panel.webview.postMessage({ type: "data", payload });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.panel.webview.postMessage({ type: "error", message });
    }
  }

  private getHtml(webview: vscode.Webview): string {
    const nonce = String(Date.now());
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cursor Pulse</title>
    <style>
      body { font-family: var(--vscode-font-family); padding: 16px; color: var(--vscode-editor-foreground); }
      .row { display: flex; gap: 8px; align-items: center; margin-bottom: 12px; }
      input, button { background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); padding: 6px 8px; border-radius: 4px; }
      button { cursor: pointer; }
      .cards { display: grid; grid-template-columns: repeat(4, minmax(140px, 1fr)); gap: 10px; margin: 12px 0; }
      .card { border: 1px solid var(--vscode-panel-border); border-radius: 6px; padding: 10px; background: var(--vscode-editor-background); }
      .title { font-size: 12px; opacity: 0.8; margin-bottom: 6px; }
      .value { font-size: 20px; font-weight: 600; }
      .muted { opacity: 0.8; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th, td { border-bottom: 1px solid var(--vscode-panel-border); padding: 6px; text-align: left; }
      .error { color: var(--vscode-editorError-foreground); margin-top: 8px; white-space: pre-wrap; }
      .section { margin-top: 18px; }
      .loading { opacity: 0.8; }
    </style>
  </head>
  <body>
    <h2>Cursor Pulse</h2>
    <p class="muted">Analytics API dashboard for your Cursor team usage.</p>
    <div class="row">
      <label>Start</label>
      <input id="startDate" placeholder="7d or 2026-05-01" />
      <label>End</label>
      <input id="endDate" placeholder="today or 2026-05-15" />
      <button id="refreshBtn">Refresh</button>
    </div>
    <div id="status" class="muted">Waiting for data...</div>
    <div id="error" class="error"></div>
    <div class="cards" id="kpis"></div>
    <div class="section">
      <h3>Total Cursor Usage (Selected Range)</h3>
      <div id="totals"></div>
    </div>
    <div class="section">
      <h3>Per Request Usage (After Request Done)</h3>
      <div id="requestUsage"></div>
    </div>

    <div class="section">
      <h3>Model Messages</h3>
      <div id="models"></div>
    </div>
    <div class="section">
      <h3>Top Leaderboard (Agent)</h3>
      <div id="leaderboard"></div>
    </div>

    <script nonce="${nonce}">
      const vscode = acquireVsCodeApi();
      const startInput = document.getElementById("startDate");
      const endInput = document.getElementById("endDate");
      const refreshBtn = document.getElementById("refreshBtn");
      const statusEl = document.getElementById("status");
      const errorEl = document.getElementById("error");
      const kpisEl = document.getElementById("kpis");
      const totalsEl = document.getElementById("totals");
      const requestUsageEl = document.getElementById("requestUsage");
      const modelsEl = document.getElementById("models");
      const leaderboardEl = document.getElementById("leaderboard");

      function sum(rows, key) {
        return rows.reduce((acc, item) => acc + (Number(item[key]) || 0), 0);
      }

      function renderKpis(payload) {
        const dauLatest = payload.dau[payload.dau.length - 1]?.dau ?? 0;
        const tabAccepted = sum(payload.tabs, "total_lines_accepted");
        const tabSuggested = sum(payload.tabs, "total_lines_suggested");
        const agentAccepted = sum(payload.agentEdits, "total_lines_accepted");
        const agentSuggested = sum(payload.agentEdits, "total_lines_suggested");
        const tabRatio = tabSuggested ? ((tabAccepted / tabSuggested) * 100).toFixed(1) : "0.0";
        const agentRatio = agentSuggested ? ((agentAccepted / agentSuggested) * 100).toFixed(1) : "0.0";

        kpisEl.innerHTML = [
          ["Current DAU", dauLatest],
          ["Tab accepted lines", tabAccepted],
          ["Tab acceptance", tabRatio + "%"],
          ["Agent acceptance", agentRatio + "%"],
        ].map(([title, value]) => '<div class="card"><div class="title">' + title + '</div><div class="value">' + value + "</div></div>").join("");
      }

      function renderModels(payload) {
        const modelCounts = {};
        for (const row of payload.models) {
          for (const [model, info] of Object.entries(row.model_breakdown || {})) {
            modelCounts[model] = (modelCounts[model] || 0) + (Number(info.messages) || 0);
          }
        }
        const rows = Object.entries(modelCounts).sort((a, b) => b[1] - a[1]);
        if (!rows.length) {
          modelsEl.innerHTML = '<p class="muted">No model usage data.</p>';
          return;
        }
        modelsEl.innerHTML = "<table><thead><tr><th>Model</th><th>Messages</th></tr></thead><tbody>" +
          rows.map(([model, count]) => "<tr><td>" + model + "</td><td>" + count + "</td></tr>").join("") +
          "</tbody></table>";
      }

      function getModelMessageTotal(rows) {
        let total = 0;
        for (const row of rows) {
          for (const info of Object.values(row.model_breakdown || {})) {
            total += Number(info.messages) || 0;
          }
        }
        return total;
      }

      function renderTotals(payload) {
        const tabAccepted = sum(payload.tabs, "total_lines_accepted");
        const tabSuggested = sum(payload.tabs, "total_lines_suggested");
        const agentAccepted = sum(payload.agentEdits, "total_lines_accepted");
        const agentSuggested = sum(payload.agentEdits, "total_lines_suggested");
        const totalAccepted = tabAccepted + agentAccepted;
        const totalSuggested = tabSuggested + agentSuggested;
        const totalMessages = getModelMessageTotal(payload.models);
        const avgDau = payload.dau.length
          ? (sum(payload.dau, "dau") / payload.dau.length).toFixed(1)
          : "0.0";

        totalsEl.innerHTML =
          "<table><thead><tr><th>Metric</th><th>Value</th></tr></thead><tbody>" +
          "<tr><td>Total accepted lines (Tab + Agent)</td><td>" + totalAccepted + "</td></tr>" +
          "<tr><td>Total suggested lines (Tab + Agent)</td><td>" + totalSuggested + "</td></tr>" +
          "<tr><td>Total model messages</td><td>" + totalMessages + "</td></tr>" +
          "<tr><td>Average DAU</td><td>" + avgDau + "</td></tr>" +
          "</tbody></table>";
      }

      function renderRequestUsage(payload) {
        const latestDau = payload.dau[payload.dau.length - 1]?.dau ?? 0;
        const tabAccepts = sum(payload.tabs, "total_accepts");
        const tabSuggestions = sum(payload.tabs, "total_suggestions");
        const tabAcceptedLines = sum(payload.tabs, "total_lines_accepted");
        const agentAcceptedLines = sum(payload.agentEdits, "total_lines_accepted");
        const modelMessages = getModelMessageTotal(payload.models);
        const rankedUsers = payload.leaderboard.agent_leaderboard?.data?.length ?? 0;
        const doneAt = new Date(payload.requestInfo.completedAt).toLocaleString();

        requestUsageEl.innerHTML =
          '<p class="muted">Request completed at ' + doneAt + " in " + payload.requestInfo.durationMs + "ms using " + payload.requestInfo.endpointCount + " endpoints.</p>" +
          "<table><thead><tr><th>Endpoint</th><th>Usage in this request result</th></tr></thead><tbody>" +
          "<tr><td>/analytics/team/dau</td><td>latest dau=" + latestDau + "</td></tr>" +
          "<tr><td>/analytics/team/tabs</td><td>suggestions=" + tabSuggestions + ", accepts=" + tabAccepts + ", accepted lines=" + tabAcceptedLines + "</td></tr>" +
          "<tr><td>/analytics/team/agent-edits</td><td>accepted lines=" + agentAcceptedLines + "</td></tr>" +
          "<tr><td>/analytics/team/models</td><td>messages=" + modelMessages + "</td></tr>" +
          "<tr><td>/analytics/team/leaderboard</td><td>ranked users in page=" + rankedUsers + "</td></tr>" +
          "</tbody></table>";
      }

      function renderLeaderboard(payload) {
        const rows = payload.leaderboard.agent_leaderboard?.data ?? [];
        if (!rows.length) {
          leaderboardEl.innerHTML = '<p class="muted">No leaderboard data.</p>';
          return;
        }
        leaderboardEl.innerHTML = "<table><thead><tr><th>Rank</th><th>Email</th><th>Accepted</th><th>Acceptance</th></tr></thead><tbody>" +
          rows.slice(0, 10).map((row) => {
            const ratio = ((Number(row.line_acceptance_ratio) || 0) * 100).toFixed(1) + "%";
            return "<tr><td>" + row.rank + "</td><td>" + row.email + "</td><td>" + row.total_lines_accepted + "</td><td>" + ratio + "</td></tr>";
          }).join("") +
          "</tbody></table>";
      }

      refreshBtn.addEventListener("click", () => {
        vscode.postMessage({
          type: "refresh",
          startDate: startInput.value.trim() || "7d",
          endDate: endInput.value.trim() || "today"
        });
      });

      window.addEventListener("message", (event) => {
        const message = event.data;
        if (message.type === "loading") {
          statusEl.textContent = "Loading analytics...";
          statusEl.className = "loading";
          errorEl.textContent = "";
          return;
        }
        if (message.type === "error") {
          statusEl.textContent = "Failed to load";
          statusEl.className = "muted";
          errorEl.textContent = message.message;
          return;
        }
        if (message.type === "data") {
          const payload = message.payload;
          startInput.value = payload.range.startDate;
          endInput.value = payload.range.endDate;
          statusEl.textContent = "Loaded range: " + payload.range.startDate + " -> " + payload.range.endDate;
          statusEl.className = "muted";
          errorEl.textContent = "";
          renderKpis(payload);
          renderTotals(payload);
          renderRequestUsage(payload);
          renderModels(payload);
          renderLeaderboard(payload);
        }
      });
    </script>
  </body>
</html>`;
  }
}
