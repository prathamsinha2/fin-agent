import { Receipt } from "lucide-react";
import { getTransactions } from "@/actions/transactions";
import { TransactionList } from "@/components/transactions/transaction-list";

export default async function TransactionsPage() {
  const { transactions, total } = await getTransactions();

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <Receipt className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
      </div>
      <TransactionList initialTransactions={transactions} initialTotal={total} />
    </div>
  );
}
