import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Lightbulb, RefreshCw, Sparkles, TrendingUp, PieChart, BookOpen, MessageCircle, ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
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

export default function Guidance() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const utils = trpc.useUtils();
  const { data: guidance, isLoading: guidanceLoading } = trpc.guidance.getAll.useQuery();

  const generateGuidance = trpc.guidance.generate.useMutation({
    onSuccess: () => {
      toast.success("Guidance tips generated successfully");
      utils.guidance.getAll.invalidate();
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
        toast.error(msg || "Failed to generate guidance");
      }
    },
  });

  if (!user) return null;

  const bestPractices = [
    { step: "1", title: "Track Your Expenses", desc: "Keep a record of all your expenses to identify areas where you can cut back", icon: BookOpen },
    { step: "2", title: "Prioritize High-Interest Debt", desc: "Focus on paying off loans with higher interest rates first to save money", icon: TrendingUp },
    { step: "3", title: "Communicate with Lenders", desc: "Don't wait for problems to escalate. Reach out to your lenders proactively", icon: MessageCircle },
    { step: "4", title: "Create a Budget", desc: "Plan your monthly income and expenses to ensure you can meet EMI obligations", icon: PieChart },
    { step: "5", title: "Avoid Taking New Debt", desc: "Focus on managing existing debt before taking on new financial obligations", icon: ShieldCheck },
  ];

  const resources = [
    { title: "Settlement Negotiation Tips", desc: "When negotiating with lenders, be honest about your financial situation, propose realistic payment terms, and get everything in writing." },
    { title: "Understanding Your Financial Health Score", desc: "Your score is based on EMI ratio, monthly surplus, and debt stress level. A higher score indicates better financial health." },
    { title: "When to Seek Professional Help", desc: "If you're struggling with multiple loans or severe financial hardship, consider consulting a financial advisor or debt counselor." },
  ];

  return (
    <DashboardLayout>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        {/* Header */}
        <motion.div variants={item}>
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Lightbulb className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">Financial Guidance</h1>
              <p className="text-muted-foreground mt-0.5">Get personalized tips and advice to improve your financial health</p>
            </div>
          </div>
        </motion.div>

        {/* Generate Button */}
        <motion.div variants={item}>
          <div className="flex gap-4">
            <Button
              onClick={() => generateGuidance.mutate()}
              disabled={generateGuidance.isPending}
              className="h-12 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 px-6"
            >
              {generateGuidance.isPending ? (
                <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="mr-2 h-5 w-5" /> Generate AI Tips</>
              )}
            </Button>
          </div>
        </motion.div>

        {/* Tips Display */}
        <motion.div variants={item}>
          {guidanceLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="text-muted-foreground">Loading guidance tips...</p>
              </div>
            </div>
          ) : guidance && guidance.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {guidance.map((tip, index) => (
                <Card key={tip.id} className="relative overflow-hidden rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm hover:shadow-lg transition-all duration-300">
                  <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#F59E0B] to-[#D97706]" />
                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center shrink-0 mt-0.5">
                        <Lightbulb className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-semibold text-foreground">Tip {index + 1}</CardTitle>
                        <CardDescription className="capitalize text-xs">{tip.guidanceType}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none bg-[#F8FAFC] dark:bg-[#334155]/20 p-4 rounded-xl border border-[#E2E8F0] dark:border-[#334155]">
                      <Streamdown>{tip.guidanceText}</Streamdown>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center px-6">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#F59E0B]/10 to-[#D97706]/10 flex items-center justify-center mb-4">
                  <Lightbulb className="h-8 w-8 text-[#F59E0B]/40" />
                </div>
                <p className="text-muted-foreground font-medium mb-1">No guidance tips yet</p>
                <p className="text-sm text-muted-foreground/70 mb-6">
                  Click the button above to generate personalized financial guidance based on your profile
                </p>
                <Button onClick={() => generateGuidance.mutate()} disabled={generateGuidance.isPending} className="h-11 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20">
                  {generateGuidance.isPending ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
                  ) : (
                    <><RefreshCw className="mr-2 h-4 w-4" /> Generate Tips</>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Best Practices */}
        <motion.div variants={item}>
          <Card className="rounded-2xl border border-[#10B981]/20 dark:border-[#10B981]/20 shadow-sm bg-gradient-to-br from-[#F0FDF4] to-[#F8FAFC] dark:from-[#1E293B] dark:to-[#1E293B] overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#10B981] to-[#059669]" />
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold text-[#065F46] dark:text-[#10B981]">General Best Practices</CardTitle>
                  <CardDescription className="text-[#065F46]/70 dark:text-[#10B981]/70">Proven strategies for managing your finances</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {bestPractices.map((bp) => (
                  <div key={bp.step} className="flex items-start gap-3 p-3 rounded-xl bg-white/70 dark:bg-[#1E293B]/70 border border-[#10B981]/10">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center text-sm font-bold text-white shrink-0">
                      {bp.step}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#065F46] dark:text-[#10B981]">{bp.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{bp.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Resources */}
        <motion.div variants={item}>
          <Card className="rounded-2xl border border-[#2563EB]/20 dark:border-[#3B82F6]/20 shadow-sm bg-gradient-to-br from-[#EFF6FF] to-[#F8FAFC] dark:from-[#1E3A5F]/30 dark:to-[#1E293B] overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2563EB] to-[#7C3AED]" />
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold text-[#1E40AF] dark:text-[#93C5FD]">Helpful Resources</CardTitle>
                  <CardDescription className="text-[#1E40AF]/70 dark:text-[#93C5FD]/70">Additional information to help you on your journey</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {resources.map((r, i) => (
                  <div key={i} className="p-4 rounded-xl bg-white/70 dark:bg-[#1E293B]/70 border border-[#2563EB]/10 flex items-start gap-3">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#2563EB]/10 to-[#7C3AED]/10 flex items-center justify-center shrink-0 mt-0.5">
                      <div className="text-sm font-bold text-gradient">{i + 1}</div>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1E40AF] dark:text-[#93C5FD]">{r.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
