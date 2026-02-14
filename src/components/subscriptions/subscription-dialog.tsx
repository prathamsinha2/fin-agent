"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createSubscription, updateSubscription } from "@/actions/subscriptions";
import {
  CATEGORY_LABELS,
  BILLING_CYCLE_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from "@/lib/constants";
import type { Subscription } from "@/types/database";

interface SubscriptionDialogProps {
  open: boolean;
  onOpenChange: () => void;
  subscription?: Subscription | null;
  onSuccess: () => void;
}

export function SubscriptionDialog({
  open,
  onOpenChange,
  subscription,
  onSuccess,
}: SubscriptionDialogProps) {
  const isEdit = !!subscription;
  const [isPending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = {
      name: form.get("name") as string,
      merchant: form.get("merchant") as string,
      amount: Number(form.get("amount")),
      billing_cycle: form.get("billing_cycle") as string,
      next_billing_date: (form.get("next_billing_date") as string) || null,
      category: (form.get("category") as string) || null,
      status: form.get("status") as string,
      cancellation_url: (form.get("cancellation_url") as string) || null,
      notes: (form.get("notes") as string) || null,
    };

    setErrors({});
    startTransition(async () => {
      const result = isEdit
        ? await updateSubscription(subscription!.id, data)
        : await createSubscription(data);

      if (result.error) {
        setErrors(result.error as Record<string, string[]>);
        const firstError = Object.values(result.error as Record<string, string[]>).flat()[0];
        toast.error(firstError || "Something went wrong");
        return;
      }

      toast.success(isEdit ? "Subscription updated" : "Subscription added");
      onSuccess();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Subscription" : "Add Subscription"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                placeholder="e.g. Netflix Premium"
                defaultValue={subscription?.name ?? ""}
                required
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="merchant">Merchant</Label>
              <Input
                id="merchant"
                name="merchant"
                placeholder="e.g. Netflix"
                defaultValue={subscription?.merchant ?? ""}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                defaultValue={subscription?.amount ?? ""}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Billing Cycle</Label>
              <Select name="billing_cycle" defaultValue={subscription?.billing_cycle ?? "monthly"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(BILLING_CYCLE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="next_billing_date">Next Billing Date</Label>
              <Input
                id="next_billing_date"
                name="next_billing_date"
                type="date"
                defaultValue={subscription?.next_billing_date ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select name="status" defaultValue={subscription?.status ?? "active"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SUBSCRIPTION_STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Select name="category" defaultValue={subscription?.category ?? ""}>
              <SelectTrigger>
                <SelectValue placeholder="Select..." />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cancellation_url">Cancellation URL (optional)</Label>
            <Input
              id="cancellation_url"
              name="cancellation_url"
              type="url"
              placeholder="https://..."
              defaultValue={subscription?.cancellation_url ?? ""}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input
              id="notes"
              name="notes"
              placeholder="Add notes..."
              defaultValue={subscription?.notes ?? ""}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={onOpenChange}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Update" : "Add Subscription"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
