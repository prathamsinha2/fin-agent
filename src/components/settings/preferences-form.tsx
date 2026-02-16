"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Mail, Globe, Bell, Shield, Plug, LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useClerk } from "@clerk/nextjs";
import { updatePreferences } from "@/actions/preferences";
import { deleteAllUserData } from "@/actions/gmail";
import { CURRENCIES, TIMEZONES } from "@/lib/constants";
import { GmailConnect } from "@/components/settings/gmail-connect";
import type { UserPreferences, GmailSyncProgress } from "@/types/database";

interface PreferencesFormProps {
  preferences: UserPreferences;
  email: string;
  gmailStatus: {
    connected: boolean;
    connectedAt: string | null;
    receiptCount: number;
    syncStatus: string;
    syncProgress: GmailSyncProgress;
    lastSyncedAt: string | null;
  };
}

export function PreferencesForm({ preferences, email, gmailStatus }: PreferencesFormProps) {
  const router = useRouter();
  const { signOut } = useClerk();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDeleteAllData() {
    setIsDeleting(true);
    try {
      const result = await deleteAllUserData();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("All data deleted successfully");
      router.refresh();
    } catch {
      toast.error("Failed to delete data");
    } finally {
      setIsDeleting(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    const data = {
      currency: form.get("currency") as string,
      timezone: form.get("timezone") as string,
      monthly_budget: form.get("monthly_budget")
        ? Number(form.get("monthly_budget"))
        : null,
      notification_email: form.get("notification_email") === "on",
      notification_push: form.get("notification_push") === "on",
      notification_renewal_days: Number(form.get("notification_renewal_days") || 3),
      notification_budget_threshold: Number(form.get("notification_budget_threshold") || 0.8),
    };

    startTransition(async () => {
      const result = await updatePreferences(data);
      if (result.error) {
        const firstError = Object.values(result.error as Record<string, string[]>).flat()[0];
        toast.error(firstError || "Failed to save preferences");
        return;
      }
      toast.success("Preferences saved");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {/* Account */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-1">
          <Globe className="w-4 h-4 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Account</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Manage your account details and preferences
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Currency</Label>
            <Select name="currency" defaultValue={preferences.currency}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Timezone</Label>
            <Select name="timezone" defaultValue={preferences.timezone}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="monthly_budget">Monthly Budget</Label>
            <Input
              id="monthly_budget"
              name="monthly_budget"
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g. 500.00"
              defaultValue={preferences.monthly_budget ?? ""}
            />
            <p className="text-xs text-muted-foreground">
              Set a monthly spending limit to receive alerts
            </p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-1">
          <Bell className="w-4 h-4 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Configure email and push notification settings
        </p>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Email Notifications</p>
              <p className="text-xs text-muted-foreground">Receive updates via email</p>
            </div>
            <Switch
              name="notification_email"
              defaultChecked={preferences.notification_email}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Push Notifications</p>
              <p className="text-xs text-muted-foreground">Receive browser push notifications</p>
            </div>
            <Switch
              name="notification_push"
              defaultChecked={preferences.notification_push}
            />
          </div>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="notification_renewal_days">Renewal Reminder (days before)</Label>
              <Input
                id="notification_renewal_days"
                name="notification_renewal_days"
                type="number"
                min="1"
                max="30"
                defaultValue={preferences.notification_renewal_days}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notification_budget_threshold">Budget Alert Threshold (%)</Label>
              <Input
                id="notification_budget_threshold"
                name="notification_budget_threshold"
                type="number"
                min="0"
                max="1"
                step="0.05"
                defaultValue={preferences.notification_budget_threshold}
              />
              <p className="text-xs text-muted-foreground">
                Alert when spending reaches this % of budget (e.g. 0.80 = 80%)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-1">
          <Shield className="w-4 h-4 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Privacy & Security</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Control your data and security preferences
        </p>

        <div className="flex items-center gap-3">
          <Mail className="w-4 h-4 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium text-foreground">Connected Email</p>
            <p className="text-sm text-muted-foreground">{email || "No email connected"}</p>
          </div>
        </div>
      </div>

      {/* Integrations */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-1">
          <Plug className="w-4 h-4 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Integrations</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Connect Gmail and other services
        </p>

        <GmailConnect gmailStatus={gmailStatus} />
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} size="lg">
          {isPending ? "Saving..." : "Save Preferences"}
        </Button>
      </div>

      {/* Danger Zone */}
      <div className="glass-card p-6 border-destructive/30">
        <div className="flex items-center gap-2 mb-1">
          <Trash2 className="w-4 h-4 text-destructive" />
          <h2 className="text-lg font-semibold text-foreground">Danger Zone</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Irreversible actions — proceed with caution
        </p>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Delete All Data</p>
              <p className="text-xs text-muted-foreground">
                Permanently delete all your emails, transactions, subscriptions, analytics, and chat history
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive" size="sm" disabled={isDeleting}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  {isDeleting ? "Deleting..." : "Delete All Data"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete all your data including email receipts,
                    transactions, subscriptions, spending analytics, and AI chat history.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteAllData}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete Everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Sign Out</p>
              <p className="text-xs text-muted-foreground">
                Sign out of your FinTrack account
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => signOut({ redirectUrl: "/" })}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
