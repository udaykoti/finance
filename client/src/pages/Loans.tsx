import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Loader2, CreditCard, Building, Banknote, TrendingUp } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { SubmitHandler } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const springAnim = { type: "spring" as const, stiffness: 100, damping: 15 };

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: springAnim },
};

const loanSchema = z.object({
  lenderName: z.string().min(1, "Lender name is required"),
  loanType: z.string().min(1, "Loan type is required"),
  outstandingAmount: z.coerce.number().positive("Amount must be positive"),
  emi: z.coerce.number().positive("EMI must be positive"),
  overdueAmount: z.coerce.number().default(0),
  overdueDuration: z.coerce.number().default(0),
  accountNumber: z.string().optional(),
  interestRate: z.coerce.number().default(0),
  remainingTenure: z.coerce.number().default(0),
});

type LoanFormData = z.infer<typeof loanSchema>;

export default function Loans() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const utils = trpc.useUtils();
  const { data: loans, isLoading } = trpc.loans.list.useQuery();
  const createLoan = trpc.loans.create.useMutation({
    onSuccess: () => {
      toast.success("Loan added successfully");
      utils.loans.list.invalidate();
      utils.financialHealth.analyze.invalidate();
      setOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add loan");
    },
  });

  const deleteLoan = trpc.loans.delete.useMutation({
    onSuccess: () => {
      toast.success("Loan deleted successfully");
      utils.loans.list.invalidate();
      utils.financialHealth.analyze.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete loan");
    },
  });

  const form = useForm<LoanFormData>({
    defaultValues: {
      lenderName: "",
      loanType: "Personal Loan",
      outstandingAmount: 0,
      emi: 0,
      overdueAmount: 0,
      overdueDuration: 0,
      accountNumber: "",
      interestRate: 0,
      remainingTenure: 0,
    },
  });

  const onSubmit: SubmitHandler<LoanFormData> = (data) => {
    const parsed = loanSchema.parse(data);
    createLoan.mutate({
      ...parsed,
      outstandingAmount: Math.round(parsed.outstandingAmount * 100),
      emi: Math.round(parsed.emi * 100),
      overdueAmount: Math.round(parsed.overdueAmount * 100),
    });
  };

  if (!user) {
    return null;
  }

  const totalOutstanding = loans?.reduce((s, l) => s + l.outstandingAmount, 0) ?? 0;
  const totalEMI = loans?.reduce((s, l) => s + l.emi, 0) ?? 0;
  const totalOverdue = loans?.reduce((s, l) => s + l.overdueAmount, 0) ?? 0;

  const formatCurrency = (amount: number) =>
    `₹${(amount / 100).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;

  return (
    <DashboardLayout>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        {/* Header */}
        <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">Loan Management</h1>
            <p className="text-muted-foreground mt-1">Add, edit, and manage all your loan accounts</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="h-11 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all px-5">
                <Plus className="mr-2 h-4 w-4" />
                Add New Loan
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-xl">Add New Loan</DialogTitle>
                <DialogDescription>Enter your loan details. All amounts should be in Rupees.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField control={form.control} name="lenderName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Lender Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., HDFC Bank" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="loanType" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Loan Type</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Personal Loan" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="outstandingAmount" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Outstanding Amount (₹)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="100000" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="emi" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Monthly EMI (₹)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="5000" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="overdueAmount" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Overdue Amount (₹)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="overdueDuration" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Overdue Duration (months)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="accountNumber" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Account Number (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Account number" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="interestRate" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Interest Rate (%)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="12" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="remainingTenure" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Remaining Tenure (months)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="24" {...field} className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1 h-11 rounded-xl">Cancel</Button>
                    <Button type="submit" disabled={createLoan.isPending} className="flex-1 h-11 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20">
                      {createLoan.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Add Loan
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </motion.div>

        {/* Stats Summary */}
        {loans && loans.length > 0 && (
          <motion.div variants={item} className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <div className="glass-card p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#EF4444] to-[#DC2626] flex items-center justify-center">
                  <Banknote className="h-4 w-4 text-white" />
                </div>
                <p className="text-xs text-muted-foreground">Total Outstanding</p>
              </div>
              <p className="text-xl font-bold text-foreground">{formatCurrency(totalOutstanding)}</p>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-white" />
                </div>
                <p className="text-xs text-muted-foreground">Total Monthly EMI</p>
              </div>
              <p className="text-xl font-bold text-foreground">{formatCurrency(totalEMI)}</p>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#EF4444] to-[#DC2626] flex items-center justify-center">
                  <Banknote className="h-4 w-4 text-white" />
                </div>
                <p className="text-xs text-muted-foreground">Total Overdue</p>
              </div>
              <p className={cn("text-xl font-bold", totalOverdue > 0 ? "text-[#EF4444]" : "text-[#10B981]")}>
                {formatCurrency(totalOverdue)}
              </p>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6] flex items-center justify-center">
                  <CreditCard className="h-4 w-4 text-white" />
                </div>
                <p className="text-xs text-muted-foreground">Total Loans</p>
              </div>
              <p className="text-xl font-bold text-foreground">{loans.length}</p>
            </div>
          </motion.div>
        )}

        {/* Loans Table */}
        <motion.div variants={item}>
          <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm overflow-hidden">
            <CardHeader className="pb-4 border-b border-[#E2E8F0]/50 dark:border-[#334155]/50">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] flex items-center justify-center">
                  <CreditCard className="h-4 w-4 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold text-foreground">Your Loans</CardTitle>
                  <CardDescription>
                    {loans?.length || 0} loan{loans?.length !== 1 ? "s" : ""} on record
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : loans && loans.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#E2E8F0]/50 dark:border-[#334155]/50">
                        <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-6 py-4">Lender</th>
                        <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-6 py-4">Type</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider px-6 py-4">Outstanding</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider px-6 py-4">EMI</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider px-6 py-4">Overdue</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider px-6 py-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loans.map((loan) => (
                        <tr key={loan.id} className="border-b border-[#E2E8F0]/30 dark:border-[#334155]/30 hover:bg-[#F8FAFC] dark:hover:bg-[#334155]/20 transition-colors last:border-0">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#2563EB]/10 to-[#7C3AED]/10 flex items-center justify-center">
                                <Building className="h-4 w-4 text-[#2563EB]" />
                              </div>
                              <span className="font-semibold text-sm text-foreground">{loan.lenderName}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-foreground">{loan.loanType}</span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className="font-semibold text-sm text-foreground">{formatCurrency(loan.outstandingAmount)}</span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className="text-sm text-foreground">{formatCurrency(loan.emi)}</span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {loan.overdueAmount > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[#EF4444]/10 text-[#EF4444]">
                                {formatCurrency(loan.overdueAmount)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[#10B981]/10 text-[#10B981]">
                                None
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteLoan.mutate({ id: loan.id })}
                              disabled={deleteLoan.isPending}
                              className="h-8 w-8 rounded-lg hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#2563EB]/10 to-[#7C3AED]/10 flex items-center justify-center mb-4">
                    <CreditCard className="h-8 w-8 text-[#2563EB]/40" />
                  </div>
                  <p className="text-muted-foreground mb-2 font-medium">No loans added yet</p>
                  <p className="text-sm text-muted-foreground/70 mb-6">Add your first loan to get started with AI-powered settlement recommendations.</p>
                  <Button onClick={() => setOpen(true)} className="h-11 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Loan
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
