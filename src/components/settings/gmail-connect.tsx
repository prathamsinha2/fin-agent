"use client";

import { useState, useEffect, useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Mail, RefreshCw, Unplug, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { disconnectGmail, getGmailSyncStatus } from "@/actions/gmail";
import type { GmailSyncProgress } from "@/types/database";

interface GmailConnectProps {
  gmailStatus: {
    connected: boolean;
    connectedAt: string | null;
    receiptCount: number;
    syncStatus: string;
    syncProgress: GmailSyncProgress;
    lastSyncedAt: string | null;
  };
}

export function GmailConnect({ gmailStatus }: GmailConnectProps) {
  const router = useRouter();
  const [isDisconnecting, startDisconnect] = useTransition();
  const [syncStatus, setSyncStatus] = useState(gmailStatus.syncStatus);
  const [progress, setProgress] = useState<GmailSyncProgress>(gmailStatus.syncProgress);
  const [isStarting, setIsStarting] = useState(false);

  const isRunning = syncStatus === "running";

  const pollStatus = useCallback(async () => {
    const result = await getGmailSyncStatus();
    setSyncStatus(result.status);
    setProgress(result.progress);
    return result.status;
  }, []);

  // Poll while sync is running
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(async () => {
      const status = await pollStatus();
      if (status !== "running") {
        clearInterval(interval);
        router.refresh();
        if (status === "completed") {
          toast.success(
            `Sync complete: ${progress.imported ?? 0} imported, ${progress.skipped ?? 0} skipped, ${progress.failed ?? 0} failed`
          );
        } else if (status === "failed") {
          toast.error(progress.error || "Sync failed");
        }
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isRunning, pollStatus, router, progress.imported, progress.skipped, progress.failed, progress.error]);

  async function handleSync() {
    setIsStarting(true);
    try {
      const res = await fetch("/api/gmail/sync", { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Failed to start sync");
        return;
      }

      setSyncStatus("running");
      setProgress({
        phase: "fetching",
        total: 0,
        processed: 0,
        imported: 0,
        skipped: 0,
        failed: 0,
        started_at: new Date().toISOString(),
      });
    } catch {
      toast.error("Failed to start sync");
    } finally {
      setIsStarting(false);
    }
  }

  function handleDisconnect() {
    startDisconnect(async () => {
      const result = await disconnectGmail();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Gmail disconnected");
      router.refresh();
    });
  }

  if (!gmailStatus.connected) {
    return (
      <div className="rounded-lg border border-border/50 bg-muted/10 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center">
            <Mail className="w-4 h-4 text-destructive" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Gmail Integration</p>
            <p className="text-xs text-muted-foreground">Auto-detect subscriptions from receipts</p>
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href="/api/gmail/auth">Connect Gmail</a>
        </Button>
      </div>
    );
  }

  const connectedDate = gmailStatus.connectedAt
    ? new Date(gmailStatus.connectedAt).toLocaleDateString()
    : "Unknown";

  const progressPercent =
    progress.total && progress.total > 0
      ? Math.round(((progress.processed ?? 0) / progress.total) * 100)
      : 0;

  return (
    <div className="rounded-lg border border-border/50 bg-muted/10 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-green-500/10 flex items-center justify-center">
            <Mail className="w-4 h-4 text-green-500" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Gmail Connected</p>
            <p className="text-xs text-muted-foreground">
              Since {connectedDate} &middot; {gmailStatus.receiptCount} receipts imported
            </p>
          </div>
        </div>
        <span className="text-xs text-green-500 bg-green-500/10 px-2.5 py-1 rounded-full">
          Active
        </span>
      </div>

      {/* Sync progress */}
      {isRunning && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {progress.phase === "fetching"
                ? "Fetching emails..."
                : `Processing ${progress.processed ?? 0}/${progress.total ?? 0} emails`}
            </span>
            <span>{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} />
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span className="text-green-500">{progress.imported ?? 0} imported</span>
            <span>{progress.skipped ?? 0} skipped</span>
            <span className="text-destructive">{progress.failed ?? 0} failed</span>
          </div>
        </div>
      )}

      {/* Last sync result */}
      {!isRunning && syncStatus === "completed" && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
          <CheckCircle className="w-3.5 h-3.5 text-green-500" />
          <span>
            Last sync: {progress.imported ?? 0} imported, {progress.skipped ?? 0} skipped, {progress.failed ?? 0} failed
          </span>
        </div>
      )}

      {!isRunning && syncStatus === "failed" && (
        <div className="flex items-center gap-2 text-xs text-destructive pt-1">
          <XCircle className="w-3.5 h-3.5" />
          <span>{progress.error || "Last sync failed"}</span>
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSync}
          disabled={isRunning || isStarting || isDisconnecting}
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRunning ? "animate-spin" : ""}`} />
          {isRunning ? "Syncing..." : isStarting ? "Starting..." : "Sync Now"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDisconnect}
          disabled={isRunning || isDisconnecting}
          className="text-destructive hover:text-destructive"
        >
          <Unplug className="w-3.5 h-3.5 mr-1.5" />
          {isDisconnecting ? "Disconnecting..." : "Disconnect"}
        </Button>
      </div>
    </div>
  );
}
