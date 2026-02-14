import { Settings } from "lucide-react";
import { currentUser } from "@clerk/nextjs/server";
import { getPreferences } from "@/actions/preferences";
import { getGmailStatus } from "@/actions/gmail";
import { PreferencesForm } from "@/components/settings/preferences-form";

export default async function SettingsPage() {
  const [preferences, user, gmailStatus] = await Promise.all([
    getPreferences(),
    currentUser(),
    getGmailStatus(),
  ]);

  const email = user?.emailAddresses[0]?.emailAddress ?? "";

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
      </div>

      <PreferencesForm preferences={preferences} email={email} gmailStatus={gmailStatus} />
    </div>
  );
}
