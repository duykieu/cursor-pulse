import * as vscode from "vscode";
import {
  AnalyticsEnvelope,
  DauRow,
  DateRange,
  LeaderboardData,
  MetricId,
  ModelUsageRow,
  UsageRow,
} from "./types";

type MetricPayloadMap = {
  dau: DauRow[];
  tabs: UsageRow[];
  "agent-edits": UsageRow[];
  models: ModelUsageRow[];
  leaderboard: LeaderboardData;
};

export class AnalyticsClient {
  private readonly config = vscode.workspace.getConfiguration("cursorPulse");

  private get apiKey(): string {
    return this.config.get<string>("apiKey", "").trim();
  }

  private get baseUrl(): string {
    return this.config.get<string>("baseUrl", "https://api.cursor.com").replace(/\/$/, "");
  }

  getDefaultRange(): DateRange {
    return {
      startDate: this.config.get<string>("defaultStartDate", "7d"),
      endDate: this.config.get<string>("defaultEndDate", "today"),
    };
  }

  hasApiKey(): boolean {
    return this.apiKey.length > 0;
  }

  async fetchMetric<M extends MetricId>(
    metric: M,
    range: DateRange,
  ): Promise<AnalyticsEnvelope<MetricPayloadMap[M]>> {
    if (!this.hasApiKey()) {
      throw new Error(
        "Missing API key. Set cursorPulse.apiKey in settings (requires admin:* scope).",
      );
    }

    const url = new URL(`${this.baseUrl}/analytics/team/${metric}`);
    url.searchParams.set("startDate", range.startDate);
    url.searchParams.set("endDate", range.endDate);

    const authHeader = Buffer.from(`${this.apiKey}:`).toString("base64");
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Basic ${authHeader}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Cursor API ${response.status}: ${text || response.statusText}`);
    }

    return (await response.json()) as AnalyticsEnvelope<MetricPayloadMap[M]>;
  }
}
