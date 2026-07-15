import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Zap, Copy, Check, Sparkles, TrendingDown, Shield, BarChart3, PiggyBank, Landmark } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import { useLocation } from "wouter";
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

export default function Settlement() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedLoanId, setSelectedLoanId] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const utils = trpc.useUtils();
  const { data: loans, isLoading: loansLoading } = trpc.loans.list.useQuery();

  const { data: recommendation, isLoading: recLoading } = trpc.settlement.getLatest.useQuery(
    { loanId: parseInt(selectedLoanId) },
    { enabled: !!selectedLoanId }
  );

  const generateRecommendation = trpc.settlement.generateRecommendation.useMutation({
    onSuccess: () => {
      toast.success("Settlement recommendation generated successfully");
      utils.settlement.getLatest.invalidate();
    },
    onError: (error) => {
      const msg = error.message || "";

      if (msg.includes("Borrower profile not found")) {
        toast.error("Please set up your Financial Profile on the Dashboard first", {
          action: { label: "Go to Dashboard", onClick: () => navigate("/dashboard") },
          duration: 6000,
        });
      } else if (msg.includes("API key not configured") || msg.includes("No API Key")) {
        toast.error("AI features require an API key. Please configure one in Settings.", {
          action: { label: "Go to Settings", onClick: () => navigate("/settings") },
          duration: 8000,
        });
      } else if (msg.includes("quota exceeded") || msg.includes("QUOTA_EXCEEDED")) {
        toast.error("API quota exceeded. Please update your API key or check your AI provider's billing.", {
          action: { label: "Go to Settings", onClick: () => navigate("/settings") },
          duration: 8000,
        });
      } else if (msg.includes("Invalid API key") || msg.includes("INVALID_KEY")) {
        toast.error("Invalid API key. Please update your API key in Settings.", {
          action: { label: "Go to Settings", onClick: () => navigate("/settings") },
          duration: 8000,
        });
      } else if (msg.includes("timed out") || msg.includes("TIMEOUT")) {
        toast.error("Request timed out. Please try again.");
      } else if (msg.includes("rate limit") || msg.includes("Too many requests")) {
        toast.error("Too many requests. Please wait a moment and try again.");
      } else {
        toast.error(msg || "Failed to generate recommendation");
      }
    },
  });

  const handleGenerate = () => {
    if (!selectedLoanId) {
      toast.error("Please select a loan first");
      return;
    }
    generateRecommendation.mutate({ loanId: parseInt(selectedLoanId) });
  };

  const handleCopy = () => {
    if (recommendation?.recommendationText) {
      navigator.clipboard.writeText(recommendation.recommendationText);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!user) {
    return null;
  }

  const selectedLoan = loans?.find((l) => l.id === parseInt(selectedLoanId));

  const getStressStyle = (level: string) => {
    const map: Record<string, string> = {
      low: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/20",
      moderate: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/20",
      high: "bg-[#F97316]/10 text-[#F97316] border-[#F97316]/20",
      critical: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/20",
    };
    return map[level] || map.low;
  };

  const formatCurrency = (amount: number) =>
    `₹${(amount / 100).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;

  return (
    <DashboardLayout>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        {/* Header */}
        <motion.div variants={item}>
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] flex items-center justify-center shadow-lg shadow-purple-500/20">
              <TrendingDown className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">Settlement Recommendations</h1>
              <p className="text-muted-foreground mt-0.5">Get AI-powered settlement strategies tailored to your financial situation</p>
            </div>
          </div>
        </motion.div>

        {/* Loan Selection Card */}
        <motion.div variants={item}>
          <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] flex items-center justify-center">
                  <Landmark className="h-4 w-4 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold text-foreground">Select Loan</CardTitle>
                  <CardDescription>Choose a loan to generate a settlement recommendation</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {loansLoading ? (
                <div className="flex items-center gap-3 py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Loading loans...</span>
                </div>
              ) : loans && loans.length > 0 ? (
                <div className="space-y-4">
                  <Select value={selectedLoanId} onValueChange={setSelectedLoanId}>
                    <SelectTrigger className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155]">
                      <SelectValue placeholder="Select a loan" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-[#E2E8F0] dark:border-[#334155]">
                      {loans.map((loan) => (
                        <SelectItem key={loan.id} value={loan.id.toString()}>
                          {loan.lenderName} - {loan.loanType} ({formatCurrency(loan.outstandingAmount)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {selectedLoan && (
                    <div className="grid gap-3 grid-cols-2 lg:grid-cols-3">
                      <div className="p-4 rounded-xl bg-gradient-to-br from-[#EF4444]/5 to-[#DC2626]/5 dark:from-[#EF4444]/10 dark:to-[#DC2626]/10 border border-[#EF4444]/10">
                        <p className="text-xs text-muted-foreground mb-1">Outstanding</p>
                        <p className="text-lg font-bold text-foreground">{formatCurrency(selectedLoan.outstandingAmount)}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-gradient-to-br from-[#F59E0B]/5 to-[#D97706]/5 dark:from-[#F59E0B]/10 dark:to-[#D97706]/10 border border-[#F59E0B]/10">
                        <p className="text-xs text-muted-foreground mb-1">Monthly EMI</p>
                        <p className="text-lg font-bold text-foreground">{formatCurrency(selectedLoan.emi)}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-gradient-to-br from-[#7C3AED]/5 to-[#6D28D9]/5 dark:from-[#8B5CF6]/10 dark:to-[#6D28D9]/10 border border-[#7C3AED]/10 col-span-2 lg:col-span-1">
                        <p className="text-xs text-muted-foreground mb-1">Overdue</p>
                        <p className={cn("text-lg font-bold", selectedLoan.overdueAmount > 0 ? "text-[#EF4444]" : "text-[#10B981]")}>
                          {formatCurrency(selectedLoan.overdueAmount)}
                        </p>
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={handleGenerate}
                    disabled={!selectedLoanId || generateRecommendation.isPending}
                    className="w-full h-12 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20 text-base"
                  >
                    {generateRecommendation.isPending ? (
                      <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Generating...</>
                    ) : (
                      <><Zap className="mr-2 h-5 w-5" /> Generate Recommendation</>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                    <Landmark className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground mb-4">No loans found</p>
                  <Button variant="outline" onClick={() => navigate("/loans")} className="rounded-xl">Add a Loan First</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recommendation Display */}
        {recLoading ? (
          <motion.div variants={item}>
            <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
              <CardContent className="flex items-center justify-center py-16">
                <div className="flex flex-col items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] flex items-center justify-center animate-pulse">
                    <Sparkles className="h-6 w-6 text-white" />
                  </div>
                  <p className="text-muted-foreground font-medium">Generating AI recommendation...</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : recommendation ? (
          <motion.div variants={item} className="space-y-4">
            {/* Metrics Summary */}
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <div className="glass-card p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center">
                    <PiggyBank className="h-4 w-4 text-white" />
                  </div>
                  <p className="text-xs text-muted-foreground">Recommended Settlement</p>
                </div>
                <p className="text-2xl font-bold text-[#10B981]">{formatCurrency(recommendation.recommendedSettlementAmount)}</p>
                <p className="text-xs text-muted-foreground mt-1">{(recommendation.settlementPercentage / 100).toFixed(1)}% of outstanding</p>
              </div>
              <div className="glass-card p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] flex items-center justify-center">
                    <Shield className="h-4 w-4 text-white" />
                  </div>
                  <p className="text-xs text-muted-foreground">Debt Stress Level</p>
                </div>
                <span className={cn("inline-flex px-3 py-1 rounded-full text-sm font-semibold capitalize border", getStressStyle(recommendation.debtStressLevel))}>
                  {recommendation.debtStressLevel}
                </span>
              </div>
              <div className="glass-card p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6] flex items-center justify-center">
                    <BarChart3 className="h-4 w-4 text-white" />
                  </div>
                  <p className="text-xs text-muted-foreground">Health Score</p>
                </div>
                <p className="text-2xl font-bold text-foreground">{recommendation.financialHealthScore}<span className="text-sm text-muted-foreground">/100</span></p>
              </div>
              <div className="glass-card p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
                    <TrendingDown className="h-4 w-4 text-white" />
                  </div>
                  <p className="text-xs text-muted-foreground">Monthly Surplus</p>
                </div>
                <p className={cn("text-2xl font-bold", recommendation.monthlySurplus >= 0 ? "text-[#10B981]" : "text-[#EF4444]")}>
                  {formatCurrency(Math.abs(recommendation.monthlySurplus))}
                </p>
              </div>
            </div>

            {/* Recommendation Text */}
            <Card className="rounded-2xl border border-[#7C3AED]/20 dark:border-[#8B5CF6]/20 shadow-sm overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#7C3AED] to-[#10B981]" />
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] flex items-center justify-center">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-semibold text-foreground">Settlement Strategy</CardTitle>
                      <CardDescription>AI-generated recommendation based on your financial profile</CardDescription>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleCopy} className="rounded-xl h-9">
                    {copied ? <><Check className="mr-1.5 h-4 w-4" /> Copied</> : <><Copy className="mr-1.5 h-4 w-4" /> Copy</>}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none bg-[#F8FAFC] dark:bg-[#334155]/20 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#334155]">
                  <Streamdown>{recommendation.recommendationText}</Streamdown>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : selectedLoanId ? (
          <motion.div variants={item}>
            <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center px-6">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#7C3AED]/10 to-[#6D28D9]/10 flex items-center justify-center mb-4">
                  <Sparkles className="h-8 w-8 text-[#7C3AED]/40" />
                </div>
                <p className="text-muted-foreground font-medium mb-1">No recommendation generated yet</p>
                <p className="text-sm text-muted-foreground/70 mb-6">Click the button above to generate an AI-powered settlement recommendation</p>
              </CardContent>
            </Card>
          </motion.div>
        ) : null}
      </motion.div>
    </DashboardLayout>
  );
}
