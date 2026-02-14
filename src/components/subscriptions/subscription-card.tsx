"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteSubscription } from "@/actions/subscriptions";
import {
  CATEGORY_LABELS,
  BILLING_CYCLE_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from "@/lib/constants";
import { formatCurrency, formatRelativeDate } from "@/lib/format";
import type { Subscription } from "@/types/database";

interface SubscriptionCardProps {
  subscription: Subscription;
  onEdit: (sub: Subscription) => void;
  onDeleted: () => void;
}

export function SubscriptionCard({ subscription: sub, onEdit, onDeleted }: SubscriptionCardProps) {
  const [isPending, startTransition] = useTransition();

  const statusColor: Record<string, string> = {
    active: "badge-emerald",
    paused: "badge-amber",
    cancelled: "badge-destructive",
    trial: "bg-chart-3/10 text-purple border border-chart-3/20 px-2.5 py-0.5 rounded-full text-xs font-medium",
  };

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteSubscription(sub.id);
      if (result.error) {
        toast.error("Failed to delete subscription");
        return;
      }
      toast.success("Subscription deleted");
      onDeleted();
    });
  }

  return (
    <div className="glass-card-hover p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-foreground truncate">{sub.name}</h3>
          <p className="text-sm text-muted-foreground truncate">{sub.merchant}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={isPending}>
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(sub)}>
              <Pencil className="w-4 h-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Amount + cycle */}
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold font-mono text-foreground">
          {formatCurrency(sub.amount, sub.currency)}
        </span>
        <span className="text-sm text-muted-foreground">
          /{BILLING_CYCLE_LABELS[sub.billing_cycle]?.toLowerCase() ?? sub.billing_cycle}
        </span>
      </div>

      {/* Next billing */}
      {sub.next_billing_date && (
        <p className="text-xs text-muted-foreground">
          Next billing: {formatRelativeDate(sub.next_billing_date)}
        </p>
      )}

      {/* Badges */}
      <div className="flex flex-wrap gap-2 mt-auto">
        <span className={statusColor[sub.status] ?? ""}>
          {SUBSCRIPTION_STATUS_LABELS[sub.status] ?? sub.status}
        </span>
        {sub.category && (
          <Badge variant="outline" className="text-xs">
            {CATEGORY_LABELS[sub.category] ?? sub.category}
          </Badge>
        )}
      </div>
    </div>
  );
}
