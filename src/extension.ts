import * as vscode from "vscode";
import { AnalyticsClient } from "./analyticsClient";
import { DashboardPanel } from "./dashboardPanel";

export function activate(context: vscode.ExtensionContext): void {
  const client = new AnalyticsClient();

  const disposable = vscode.commands.registerCommand("cursorPulse.openDashboard", async () => {
    if (!client.hasApiKey()) {
      const action = await vscode.window.showWarningMessage(
        "Cursor Pulse needs cursorPulse.apiKey (admin:* scope) to call Analytics API.",
        "Open Settings",
      );
      if (action === "Open Settings") {
        await vscode.commands.executeCommand(
          "workbench.action.openSettings",
          "cursorPulse.apiKey",
        );
      }
      return;
    }

    new DashboardPanel(context, client);
  });

  context.subscriptions.push(disposable);
}

export function deactivate(): void {
  // no-op
}
