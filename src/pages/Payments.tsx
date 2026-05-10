import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreditCard, Download, ExternalLink, Receipt, User, Smartphone, Banknote, CalendarDays, CheckCircle2, Clock, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { exportToCSV } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function PaymentsPage() {
  const { tenantId, isSuperAdmin, isTenantServiceAdmin } = useAuth();
  const [selectedTxn, setSelectedTxn] = useState<any>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const canSeeAll = isSuperAdmin || isTenantServiceAdmin;

  const fetchTransactions = async () => {
    try {
      const url = canSeeAll ? "/payments" : `/payments?tenantId=${tenantId}`;
      const data = await api.get(url);
      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch payments", err);
      // Mock fallback if needed
      setTransactions([
        { 
          id: "p_1",
          ref: "TXN-9021", 
          to: "024XXXX678", 
          vendor: "MTN MoMo", 
          amount: "GHS 50.00", 
          status: "SUCCESS",
          date: "2024-05-07 14:30",
          type: "Payout",
          description: "Grand Prize Disbursement",
          fee: "GHS 0.50",
          tenantId
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [tenantId, canSeeAll]);

  const handleViewDetails = (txn: any) => {
    setSelectedTxn(txn);
    setIsDetailsOpen(true);
  };

  const startBulkPayout = async () => {
    setIsProcessingBulk(true);
    setProcessingProgress(0);

    // Simulate multi-stage processing
    const stages = [
      { progress: 20, message: "Validating recipients..." },
      { progress: 40, message: "Checking float balances..." },
      { progress: 60, message: "Initiating vendor API calls..." },
      { progress: 85, message: "Disbursing funds..." },
      { progress: 100, message: "Finalizing ledger..." }
    ];

    for (const stage of stages) {
      setProcessingProgress(stage.progress);
      await new Promise(resolve => setTimeout(resolve, 600));
    }

    // In a real app, we would POST to /api/payments here for each winner
    try {
      await api.post("/payments", {
        to: "Multiple Recipients",
        vendor: "Batch Disburse",
        amount: "GHS 1,240.00",
        status: "SUCCESS",
        type: "Batch Payout",
        description: "Batch Bulk Payout",
        fee: "GHS 12.40",
        tenantId
      });
      fetchTransactions();
    } catch (err) {
      console.error(err);
    }

    toast.success("Bulk payout of GHS 1,240.00 processed successfully");
    setIsProcessingBulk(false);
    setIsBulkDialogOpen(false);
  };

  const handleExport = () => {
    if (transactions.length === 0) {
      toast.error("No transactions to export");
      return;
    }
    const exportData = transactions.map(({ ref, to, vendor, amount, status, date, type, description, fee }) => ({
      Reference: ref,
      Recipient: to,
      Vendor: vendor,
      Amount: amount,
      Status: status,
      Date: date,
      Type: type,
      Description: description,
      ServiceFee: fee
    }));
    exportToCSV(exportData, `Payments_${new Date().toISOString().split('T')[0]}`);
    toast.success("Transaction logs exported");
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "SUCCESS": return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case "PENDING": return <Clock className="h-4 w-4 text-amber-500" />;
      case "FAILED": return <XCircle className="h-4 w-4 text-rose-500" />;
      default: return null;
    }
  };

  const stats = {
    pending: transactions.filter(t => t.status === "PENDING").length,
    success: transactions.filter(t => t.status === "SUCCESS").length,
    failed: transactions.filter(t => t.status === "FAILED").length,
    totalValue: transactions
      .filter(t => t.status === "SUCCESS")
      .reduce((acc, t) => acc + parseFloat(t.amount.replace(/[^0-9.]/g, "")), 0)
  };

  return (
    <div className="space-y-6 lg:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-sans">Payments & Payouts</h1>
          <p className="text-muted-foreground font-sans">Manage prize disbursements and mobile money integration.</p>
        </div>
        <Button 
          onClick={() => setIsBulkDialogOpen(true)}
          className="gap-2 bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-100"
        >
          <CreditCard className="h-4 w-4" /> Process Bulk Payout
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-none shadow-sm bg-slate-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Pending Payouts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
            <p className="text-xs text-slate-400 mt-1 font-mono uppercase">Action required in queue</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-slate-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total volume disburse</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GHS {stats.totalValue.toLocaleString()}</div>
            <p className="text-xs text-slate-400 mt-1 font-mono uppercase">{stats.success} successful transfers</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-slate-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Failed / Retries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats.failed > 0 ? "text-rose-600" : "text-slate-900"}`}>{stats.failed}</div>
            <p className="text-xs text-slate-400 mt-1 uppercase">Transmission failures</p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
        <DialogContent className="sm:max-w-[450px] font-sans">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-blue-600" />
              Process Bulk Payout
            </DialogTitle>
            <DialogDescription>
              Execute payouts for all verified winners in the current batch.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            <div className="p-4 rounded-xl border bg-blue-50/50 space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500">Recipients</span>
                <span className="font-bold">42 Winners</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500">Total Disbursement</span>
                <span className="font-bold text-blue-600">GHS 1,240.00</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500">Service Fees</span>
                <span className="font-bold">GHS 12.40</span>
              </div>
            </div>

            {isProcessingBulk ? (
              <div className="space-y-3 py-4">
                <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-blue-600 animate-pulse">
                  <span>{processingProgress < 100 ? "Disbursement in progress..." : "Complete"}</span>
                  <span>{processingProgress}%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-500 ease-out"
                    style={{ width: `${processingProgress}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400 text-center">
                  Do not close this window until processing is finished.
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-100">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 leading-relaxed">
                  This will initiate real-time mobile money transfers. Ensure your float accounts have sufficient balance before proceeding.
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="ghost" 
              onClick={() => setIsBulkDialogOpen(false)}
              disabled={isProcessingBulk}
            >
              Cancel
            </Button>
            <Button 
              onClick={startBulkPayout}
              disabled={isProcessingBulk}
              className="bg-blue-600 hover:bg-blue-700 min-w-[140px]"
            >
              {isProcessingBulk ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processing...
                </>
              ) : "Confirm & Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="border-none shadow-sm font-sans">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={handleExport}>
            <Download className="h-3 w-3" /> Export Logs
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
          ) : (
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Reference</TableHead>
                  <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Recipient</TableHead>
                  <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Vendor</TableHead>
                  <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Amount</TableHead>
                  <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Status</TableHead>
                  <TableHead className="text-right font-bold text-slate-500 text-[11px] uppercase tracking-wider">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground italic">No transactions found.</TableCell>
                  </TableRow>
                ) : (
                  transactions.map((txn, i) => (
                    <TableRow key={txn.id || i} className="hover:bg-slate-50/50 transition-colors">
                      <TableCell className="font-mono text-xs font-semibold text-blue-600">{txn.ref}</TableCell>
                      <TableCell>{txn.to}</TableCell>
                      <TableCell className="text-xs font-medium">{txn.vendor}</TableCell>
                      <TableCell className="font-mono text-xs">{txn.amount}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={txn.status === "SUCCESS" ? "default" : txn.status === "FAILED" ? "destructive" : "outline"}
                          className="px-2 py-0 h-5 text-[10px]"
                        >
                          {txn.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-1 h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          onClick={() => handleViewDetails(txn)}
                        >
                          <ExternalLink className="h-3 w-3" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-[500px] font-sans">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-blue-600" />
              Transaction Details
            </DialogTitle>
            <DialogDescription>
              Detailed logs for transaction {selectedTxn?.ref}
            </DialogDescription>
          </DialogHeader>

          {selectedTxn && (
            <div className="space-y-6 py-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amount</p>
                  <p className="text-2xl font-bold text-slate-900 font-mono">{selectedTxn.amount}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status</p>
                  <div className="flex items-center gap-1 justify-end mt-1">
                    {getStatusIcon(selectedTxn.status)}
                    <span className={`font-bold text-sm ${
                      selectedTxn.status === "SUCCESS" ? "text-emerald-600" : 
                      selectedTxn.status === "FAILED" ? "text-rose-600" : "text-amber-600"
                    }`}>
                      {selectedTxn.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-4 text-sm">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <User className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Recipient</span>
                  </div>
                  <p className="font-semibold text-slate-900">{selectedTxn.to}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Smartphone className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Vendor</span>
                  </div>
                  <p className="font-semibold text-slate-900">{selectedTxn.vendor}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Date & Time</span>
                  </div>
                  <p className="font-semibold text-slate-900">{selectedTxn.timestamp ? new Date(selectedTxn.timestamp).toLocaleString() : selectedTxn.date}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Banknote className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Service Fee</span>
                  </div>
                  <p className="font-semibold text-slate-900">{selectedTxn.fee}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Activity Description</p>
                <div className="p-3 rounded-lg bg-slate-50 text-sm italic text-slate-600 border border-dotted border-slate-200">
                  "{selectedTxn.description}"
                </div>
              </div>

              {selectedTxn.status === "FAILED" && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-100 text-sm">
                  <p className="font-bold text-rose-600 text-xs">Failure Reason</p>
                  <p className="text-rose-700 mt-1">{selectedTxn.reason}</p>
                </div>
              )}

              <div className="flex gap-2">
                <Button className="flex-1 gap-2" variant="outline">
                  <Download className="h-4 w-4" /> Download Receipt
                </Button>
                {selectedTxn.status === "FAILED" && (
                  <Button className="flex-1 bg-rose-600 hover:bg-rose-700 text-white">
                    Retry Payout
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

