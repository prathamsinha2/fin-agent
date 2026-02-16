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
import { createTransaction, updateTransaction } from "@/actions/transactions";
import { CATEGORY_LABELS, TRANSACTION_TYPE_LABELS, PAYMENT_MODE_LABELS } from "@/lib/constants";
import type { Transaction } from "@/types/database";

interface TransactionDialogProps {
  open: boolean;
  onOpenChange: () => void;
  transaction?: Transaction | null;
  onSuccess: () => void;
}

export function TransactionDialog({
  open,
  onOpenChange,
  transaction,
  onSuccess,
}: TransactionDialogProps) {
  const isEdit = !!transaction;
  const [isPending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = {
      merchant: form.get("merchant") as string,
      amount: Number(form.get("amount")),
      type: form.get("type") as string,
      category: (form.get("category") as string) || null,
      transaction_date: form.get("transaction_date") as string,
      description: (form.get("description") as string) || null,
      payment_mode: (form.get("payment_mode") as string) || null,
      payment_source: (form.get("payment_source") as string) || null,
    };

    setErrors({});
    startTransition(async () => {
      const result = isEdit
        ? await updateTransaction(transaction!.id, data)
        : await createTransaction(data);

      if (result.error) {
        setErrors(result.error as Record<string, string[]>);
        const firstError = Object.values(result.error as Record<string, string[]>).flat()[0];
        toast.error(firstError || "Something went wrong");
        return;
      }

      toast.success(isEdit ? "Transaction updated" : "Transaction added");
      onSuccess();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Transaction" : "Add Transaction"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="merchant">Merchant</Label>
            <Input
              id="merchant"
              name="merchant"
              placeholder="e.g. Netflix, Amazon"
              defaultValue={transaction?.merchant ?? ""}
              required
            />
            {errors.merchant && <p className="text-xs text-destructive">{errors.merchant[0]}</p>}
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
                defaultValue={transaction?.amount ?? ""}
                required
              />
              {errors.amount && <p className="text-xs text-destructive">{errors.amount[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="transaction_date">Date</Label>
              <Input
                id="transaction_date"
                name="transaction_date"
                type="date"
                defaultValue={
                  transaction?.transaction_date ?? new Date().toISOString().split("T")[0]
                }
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select name="type" defaultValue={transaction?.type ?? "one_time"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select name="category" defaultValue={transaction?.category ?? ""}>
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Payment Mode</Label>
              <Select name="payment_mode" defaultValue={transaction?.payment_mode ?? ""}>
                <SelectTrigger>
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_MODE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment_source">Payment Source</Label>
              <Input
                id="payment_source"
                name="payment_source"
                placeholder="e.g. HDFC Bank, Google Pay"
                defaultValue={transaction?.payment_source ?? ""}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Input
              id="description"
              name="description"
              placeholder="Add a note..."
              defaultValue={transaction?.description ?? ""}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={onOpenChange}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Update" : "Add Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
