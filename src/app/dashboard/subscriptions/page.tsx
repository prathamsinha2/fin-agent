import { CreditCard } from "lucide-react";
import { getSubscriptions } from "@/actions/subscriptions";
import { getPreferences } from "@/actions/preferences";
import { SubscriptionList } from "@/components/subscriptions/subscription-list";

export default async function SubscriptionsPage() {
  const [subscriptions, preferences] = await Promise.all([
    getSubscriptions(),
    getPreferences(),
  ]);

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <CreditCard className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Subscriptions</h1>
      </div>
      <SubscriptionList initialSubscriptions={subscriptions} currency={preferences.currency} />
    </div>
  );
}
