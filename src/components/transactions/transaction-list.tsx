"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Receipt, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { TransactionDialog } from "./transaction-dialog";
import { TransactionRowActions } from "./transaction-row-actions";
import { CATEGORY_LABELS, TRANSACTION_TYPE_LABELS, PAYMENT_MODE_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import { getTransactions, type TransactionFilters } from "@/actions/transactions";
import type { Transaction, TransactionCategory, PaymentMode } from "@/types/database";

interface TransactionListProps {
  initialTransactions: Transaction[];
  initialTotal: number;
}

export function TransactionList({ initialTransactions, initialTotal }: TransactionListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [transactions, setTransactions] = useState(initialTransactions);
  const [total, setTotal] = useState(initialTotal);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<TransactionFilters>({});

  function applyFilters(newFilters: Partial<TransactionFilters>) {
    const updated = { ...filters, ...newFilters, page: 1 };
    setFilters(updated);
    startTransition(async () => {
      const result = await getTransactions(updated);
      setTransactions(result.transactions);
      setTotal(result.total);
    });
  }

  function goToPage(page: number) {
    const updated = { ...filters, page };
    setFilters(updated);
    startTransition(async () => {
      const result = await getTransactions(updated);
      setTransactions(result.transactions);
      setTotal(result.total);
    });
  }

  const currentPage = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const totalPages = Math.ceil(total / pageSize);

  function handleEdit(transaction: Transaction) {
    setEditingTransaction(transaction);
    setDialogOpen(true);
  }

  function handleDialogClose() {
    setDialogOpen(false);
    setEditingTransaction(null);
  }

  function handleSuccess() {
    handleDialogClose();
    router.refresh();
    startTransition(async () => {
      const result = await getTransactions(filters);
      setTransactions(result.transactions);
      setTotal(result.total);
    });
  }

  const typeColor: Record<string, string> = {
    subscription: "bg-chart-1/10 text-blue-400 border-chart-1/20",
    one_time: "bg-chart-2/10 text-emerald border-chart-2/20",
    recurring: "bg-chart-3/10 text-purple border-chart-3/20",
    refund: "bg-chart-5/10 text-destructive border-chart-5/20",
  };

  const paymentModeColor: Record<string, string> = {
    upi: "bg-green-500/10 text-green-400 border-green-500/20",
    credit_card: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    debit_card: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
    net_banking: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    wallet: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    auto_debit: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    other: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  };

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search merchants..."
            className="pl-9"
            onChange={(e) => applyFilters({ search: e.target.value || undefined })}
          />
        </div>
        <Select
          onValueChange={(v) =>
            applyFilters({ category: v === "all" ? null : (v as TransactionCategory) })
          }
        >
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          onValueChange={(v) =>
            applyFilters({ type: v === "all" ? null : (v as Transaction["type"]) })
          }
        >
          <SelectTrigger className="w-full sm:w-[140px]">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          onValueChange={(v) =>
            applyFilters({ payment_mode: v === "all" ? null : (v as PaymentMode) })
          }
        >
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Payment Mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Modes</SelectItem>
            {Object.entries(PAYMENT_MODE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Transaction
        </Button>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Receipt className="w-12 h-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-1">No transactions yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add your first transaction to start tracking your spending.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Transaction
            </Button>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody className={isPending ? "opacity-50" : ""}>
                {transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDate(t.transaction_date)}
                    </TableCell>
                    <TableCell className="font-medium">{t.merchant}</TableCell>
                    <TableCell>
                      {t.category && (
                        <Badge variant="outline" className="text-xs">
                          {CATEGORY_LABELS[t.category] ?? t.category}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs border ${typeColor[t.type] ?? ""}`} variant="outline">
                        {TRANSACTION_TYPE_LABELS[t.type] ?? t.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {t.payment_mode && (
                        <Badge className={`text-xs border ${paymentModeColor[t.payment_mode] ?? ""}`} variant="outline">
                          {PAYMENT_MODE_LABELS[t.payment_mode] ?? t.payment_mode}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {t.payment_source ?? ""}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {t.type === "refund" ? "+" : "-"}
                      {formatCurrency(t.amount, t.currency)}
                    </TableCell>
                    <TableCell>
                      <TransactionRowActions
                        transaction={t}
                        onEdit={handleEdit}
                        onDeleted={handleSuccess}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border/50">
                <p className="text-sm text-muted-foreground">
                  Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, total)} of {total}
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={currentPage <= 1 || isPending}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                    .reduce<(number | "ellipsis")[]>((acc, p, idx, arr) => {
                      if (idx > 0 && p - (arr[idx - 1]) > 1) acc.push("ellipsis");
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((item, idx) =>
                      item === "ellipsis" ? (
                        <span key={`e-${idx}`} className="px-1 text-sm text-muted-foreground">...</span>
                      ) : (
                        <Button
                          key={item}
                          variant={item === currentPage ? "default" : "ghost"}
                          size="sm"
                          className="w-8 h-8 p-0"
                          disabled={isPending}
                          onClick={() => goToPage(item)}
                        >
                          {item}
                        </Button>
                      )
                    )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={currentPage >= totalPages || isPending}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Dialog */}
      <TransactionDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        transaction={editingTransaction}
        onSuccess={handleSuccess}
      />
    </>
  );
}

