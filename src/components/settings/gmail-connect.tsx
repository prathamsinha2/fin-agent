"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Mail, RefreshCw, Unplug, CheckCircle, XCircle, StopCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { disconnectGmail, getGmailSyncStatus, cancelGmailSync } from "@/actions/gmail";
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
  const [isCancelling, setIsCancelling] = useState(false);
  const [showLogs, setShowLogs] = useState(true);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const isRunning = syncStatus === "running";
  const logs = progress.logs ?? [];

  // Auto-scroll logs to bottom
  useEffect(() => {
    if (showLogs && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs.length, showLogs]);


  // Poll while sync is running
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(async () => {
      // pollStatus returns status; use getGmailSyncStatus directly for fresh data
      const result = await getGmailSyncStatus();
      setSyncStatus(result.status);
      setProgress(result.progress);

      if (result.status !== "running") {
        clearInterval(interval);
        setIsCancelling(false);
        router.refresh();
        // Use fresh polled data for toast, not stale closure state
        const p = result.progress;
        if (result.status === "completed") {
          toast.success(
            `Sync complete: ${p.imported ?? 0} imported, ${p.skipped ?? 0} skipped, ${p.failed ?? 0} failed`
          );
        } else if (result.status === "cancelled") {
          toast.info(
            `Sync cancelled: ${p.imported ?? 0} imported, ${p.skipped ?? 0} skipped`
          );
        } else if (result.status === "failed") {
          toast.error(p.error || "Sync failed");
        }
      }
    }, 3000);

    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, router]);

  async function handleSync() {
    setIsStarting(true);
    setShowLogs(true);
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
        logs: [],
      });
    } catch {
      toast.error("Failed to start sync");
    } finally {
      setIsStarting(false);
    }
  }

  async function handleCancel() {
    setIsCancelling(true);
    try {
      const result = await cancelGmailSync();
      if (result.error) {
        toast.error(result.error);
        setIsCancelling(false);
      }
    } catch {
      toast.error("Failed to cancel sync");
      setIsCancelling(false);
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
                ? "Fetching emails from the last 180 days..."
                : `Processing ${progress.processed ?? 0}/${progress.total ?? 0} emails`}
            </span>
            <span>{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} />
          <div className="flex items-center justify-between">
            <div className="flex gap-3 text-xs text-muted-foreground">
              <span className="text-green-500">{progress.imported ?? 0} imported</span>
              <span>{progress.skipped ?? 0} skipped</span>
              <span className="text-destructive">{progress.failed ?? 0} failed</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              disabled={isCancelling}
              className="text-destructive hover:text-destructive h-7 px-2 text-xs"
            >
              <StopCircle className="w-3.5 h-3.5 mr-1" />
              {isCancelling ? "Cancelling..." : "Cancel"}
            </Button>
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

      {!isRunning && syncStatus === "cancelled" && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
          <StopCircle className="w-3.5 h-3.5 text-yellow-500" />
          <span>
            Sync cancelled: {progress.imported ?? 0} imported, {progress.skipped ?? 0} skipped, {progress.failed ?? 0} failed
          </span>
        </div>
      )}

      {!isRunning && syncStatus === "failed" && (
        <div className="flex items-center gap-2 text-xs text-destructive pt-1">
          <XCircle className="w-3.5 h-3.5" />
          <span>{progress.error || "Last sync failed"}</span>
        </div>
      )}

      {/* Sync logs */}
      {logs.length > 0 && (
        <div className="pt-1">
          <button
            onClick={() => setShowLogs(!showLogs)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mb-1"
          >
            {showLogs ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            Sync Logs ({logs.length})
          </button>
          {showLogs && (
            <div className="max-h-48 overflow-y-auto rounded border border-border/50 bg-black/20 p-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {logs.map((log, i) => (
                <div key={i} className={log.includes("ERROR") || log.includes("Rate limited") ? "text-destructive" : (log.includes("->") || log.includes("imported")) ? "text-green-400/80" : ""}>
                  {log}
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2 pt-1">
        <div className="flex gap-2">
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
        {!isRunning && (
          <p className="text-[11px] text-muted-foreground">
            Scans your inbox for the last 180 days
          </p>
        )}
      </div>
    </div>
  );
}
