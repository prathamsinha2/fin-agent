"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubscriptionCard } from "./subscription-card";
import { SubscriptionDialog } from "./subscription-dialog";
import { formatCurrency } from "@/lib/format";
import type { Subscription } from "@/types/database";

interface SubscriptionListProps {
  initialSubscriptions: Subscription[];
  currency?: string;
}

export function SubscriptionList({ initialSubscriptions, currency = "USD" }: SubscriptionListProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered =
    statusFilter === "all"
      ? initialSubscriptions
      : initialSubscriptions.filter((s) => s.status === statusFilter);

  const totalMonthlyCost = initialSubscriptions
    .filter((s) => s.status === "active")
    .reduce((sum, s) => {
      const amount = Number(s.amount);
      switch (s.billing_cycle) {
        case "weekly": return sum + amount * 4.33;
        case "monthly": return sum + amount;
        case "quarterly": return sum + amount / 3;
        case "yearly": return sum + amount / 12;
        default: return sum + amount;
      }
    }, 0);

  function handleEdit(sub: Subscription) {
    setEditingSub(sub);
    setDialogOpen(true);
  }

  function handleDialogClose() {
    setDialogOpen(false);
    setEditingSub(null);
  }

  function handleSuccess() {
    handleDialogClose();
    router.refresh();
  }

  return (
    <>
      {/* Summary + Add */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="glass-card px-5 py-3">
          <p className="text-xs text-muted-foreground">Est. Monthly Cost</p>
          <p className="text-xl font-bold font-mono text-foreground">
            {formatCurrency(totalMonthlyCost, currency)}
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Subscription
        </Button>
      </div>

      {/* Filter Tabs */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="all">All ({initialSubscriptions.length})</TabsTrigger>
          <TabsTrigger value="active">
            Active ({initialSubscriptions.filter((s) => s.status === "active").length})
          </TabsTrigger>
          <TabsTrigger value="paused">Paused</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center py-16 px-4 text-center">
          <CreditCard className="w-12 h-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-1">No subscriptions yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Track your recurring subscriptions to stay on top of your spending.
          </p>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Subscription
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sub) => (
            <SubscriptionCard
              key={sub.id}
              subscription={sub}
              onEdit={handleEdit}
              onDeleted={() => router.refresh()}
            />
          ))}
        </div>
      )}

      {/* Dialog */}
      <SubscriptionDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        subscription={editingSub}
        onSuccess={handleSuccess}
      />
    </>
  );
}
