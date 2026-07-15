import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  TrendingDown,
  Wallet,
  Plus,
  UserCircle,
  Loader2,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  BarChart3,
  Target,
  CreditCard,
  FileText,
  Landmark,
  Activity,
  Lightbulb,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { motion } from "framer-motion";

const profileSchema = z.object({
  monthlyIncome: z.number().positive("Income must be positive"),
  monthlyExpenses: z.number().min(0, "Expenses cannot be negative"),
  employmentStatus: z.string().min(1, "Employment status is required"),
});

type ProfileFormData = z.infer<typeof profileSchema>;

const springAnim = { type: "spring" as const, stiffness: 100, damping: 15 };

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: springAnim },
};

function ProfileFormDialog({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: { monthlyIncome: number; monthlyExpenses: number; employmentStatus: string } | null;
}) {
  const utils = trpc.useUtils();
  const updateProfile = trpc.profile.update.useMutation({
    onSuccess: () => {
      toast.success("Financial profile updated successfully");
      utils.profile.get.invalidate();
      utils.financialHealth.analyze.invalidate();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update profile");
    },
  });

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      monthlyIncome: 0,
      monthlyExpenses: 0,
      employmentStatus: "employed",
    },
  });

  useEffect(() => {
    if (profile) {
      form.reset({
        monthlyIncome: Math.round(profile.monthlyIncome / 100),
        monthlyExpenses: Math.round(profile.monthlyExpenses / 100),
        employmentStatus: profile.employmentStatus,
      });
    }
  }, [profile, form.reset]);

  const onSubmit: SubmitHandler<ProfileFormData> = (data) => {
    const parsed = profileSchema.parse(data);
    updateProfile.mutate({
      monthlyIncome: Math.round(parsed.monthlyIncome * 100),
      monthlyExpenses: Math.round(parsed.monthlyExpenses * 100),
      employmentStatus: parsed.employmentStatus,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {!profile && (
        <DialogTrigger asChild>
          <Button className="gradient-primary text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all rounded-xl h-11 px-5">
            <Plus className="mr-2 h-4 w-4" />
            Set Up Financial Profile
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">{profile ? "Edit Financial Profile" : "Financial Profile"}</DialogTitle>
          <DialogDescription>
            {profile
              ? "Update your monthly income and expenses."
              : "Enter your monthly income and expenses to get started."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="monthlyIncome" className="text-sm font-medium">Monthly Income (₹)</Label>
            <Input
              id="monthlyIncome"
              type="number"
              placeholder="50000"
              className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30"
              {...form.register("monthlyIncome", { valueAsNumber: true })}
            />
            {form.formState.errors.monthlyIncome && (
              <p className="text-sm text-destructive">{form.formState.errors.monthlyIncome.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="monthlyExpenses" className="text-sm font-medium">Monthly Expenses (₹)</Label>
            <Input
              id="monthlyExpenses"
              type="number"
              placeholder="30000"
              className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30"
              {...form.register("monthlyExpenses", { valueAsNumber: true })}
            />
            {form.formState.errors.monthlyExpenses && (
              <p className="text-sm text-destructive">{form.formState.errors.monthlyExpenses.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="employmentStatus" className="text-sm font-medium">Employment Status</Label>
            <Input
              id="employmentStatus"
              placeholder="employed"
              className="h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155] focus-visible:ring-2 focus-visible:ring-[#2563EB]/30"
              {...form.register("employmentStatus")}
            />
            {form.formState.errors.employmentStatus && (
              <p className="text-sm text-destructive">{form.formState.errors.employmentStatus.message}</p>
            )}
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1 h-11 rounded-xl">
              Cancel
            </Button>
            <Button type="submit" disabled={updateProfile.isPending} className="flex-1 h-11 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20">
              {updateProfile.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Profile
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  trend,
  trendUp,
  color,
  delay = 0,
}: {
  icon: any;
  label: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  color: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, ...springAnim }}
      className="glass-card group cursor-default overflow-hidden"
    >
      <div className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className={cn(
            "h-10 w-10 rounded-xl flex items-center justify-center",
            color
          )}>
            <Icon className="h-5 w-5 text-white" />
          </div>
          {trend && (
            <span className={cn(
              "flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded-full",
              trendUp ? "text-[#10B981] bg-[#10B981]/10" : "text-[#EF4444] bg-[#EF4444]/10"
            )}>
              {trendUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {trend}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground mb-1">{label}</p>
        <p className="text-2xl font-bold text-foreground tracking-tight">{value}</p>
      </div>
    </motion.div>
  );
}

function CircularHealthScore({ score, size = 140 }: { score: number; size?: number }) {
  const radius = size / 2 - 12;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const strokeWidth = 10;

  const getColor = (s: number) => {
    if (s >= 80) return "#10B981";
    if (s >= 60) return "#3B82F6";
    if (s >= 40) return "#F59E0B";
    return "#EF4444";
  };

  const getLabel = (s: number) => {
    if (s >= 80) return "Excellent";
    if (s >= 60) return "Good";
    if (s >= 40) return "Average";
    return "Needs Work";
  };

  const color = getColor(score);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#E2E8F0] dark:text-[#334155]"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="drop-shadow-[0_0_8px_rgba(37,99,235,0.3)]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-3xl font-bold tracking-tight"
          style={{ color }}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, type: "spring" as const, stiffness: 100 }}
        >
          {score}
        </motion.span>
        <span className="text-xs font-medium text-muted-foreground -mt-0.5">{getLabel(score)}</span>
      </div>
    </div>
  );
}

function QuickActionCard({
  icon: Icon,
  label,
  desc,
  onClick,
  gradient,
}: {
  icon: any;
  label: string;
  desc: string;
  onClick: () => void;
  gradient: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-3 p-5 rounded-2xl border text-left transition-all duration-200 shadow-sm hover:shadow-lg",
        "bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]/30 dark:hover:border-[#3B82F6]/30"
      )}
    >
      <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", gradient)}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <div>
        <p className="font-semibold text-foreground text-sm">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
      </div>
    </motion.button>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  const { data: financialHealth, isLoading: healthLoading } = trpc.financialHealth.analyze.useQuery();
  const { data: profile, isLoading: profileLoading } = trpc.profile.get.useQuery();
  const { data: loans } = trpc.loans.list.useQuery();

  if (!user) {
    return null;
  }

  const totalDebt = financialHealth?.totalOutstandingAmount ?? 0;
  const totalEMI = financialHealth?.totalMonthlyEMI ?? 0;
  const monthlySurplus = financialHealth?.monthlySurplus ?? 0;
  const healthScore = financialHealth?.financialHealthScore ?? 0;
  const stressLevel = financialHealth?.debtStressLevel ?? "unknown";
  const emiRatio = financialHealth?.emiRatio ?? 0;
  const loanCount = financialHealth?.loansCount ?? loans?.length ?? 0;

  const formatCurrency = (amount: number) =>
    `₹${(amount / 100).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;

  const timeOfDay = new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 18 ? "Afternoon" : "Evening";

  const getStressBadge = (level: string) => {
    const config: Record<string, { label: string; color: string; bg: string }> = {
      low: { label: "Low Stress", color: "text-[#10B981]", bg: "bg-[#10B981]/10" },
      moderate: { label: "Moderate", color: "text-[#F59E0B]", bg: "bg-[#F59E0B]/10" },
      high: { label: "High Stress", color: "text-[#F97316]", bg: "bg-[#F97316]/10" },
      critical: { label: "Critical", color: "text-[#EF4444]", bg: "bg-[#EF4444]/10" },
    };
    const c = config[level] || config.low;
    return (
      <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold", c.color, c.bg)}>
        {c.label}
      </span>
    );
  };

  return (
    <DashboardLayout>
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-6"
      >
        {/* ── Hero Welcome Card ── */}
        <motion.div variants={item}>
          <div className="relative overflow-hidden rounded-2xl gradient-hero p-6 lg:p-8 shadow-xl shadow-blue-500/20">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-white/5 rounded-full translate-y-1/2" />
            <div className="absolute top-1/2 right-1/4 w-32 h-32 bg-white/5 rounded-full" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-3">
                <p className="text-white/70 text-sm font-medium">Good {timeOfDay},</p>
                <h1 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">
                  {user?.name || "User"} 👋
                </h1>
                <p className="text-white/80 text-sm max-w-lg">
                  Here's your financial snapshot. We've analyzed your debt situation and have personalized recommendations ready.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => navigate("/settlement")}
                  className="h-11 px-5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-semibold backdrop-blur-sm transition-all flex items-center gap-2 shadow-lg"
                >
                  <TrendingDown className="h-4 w-4" />
                  Generate Settlement Plan
                </button>
                <button
                  onClick={() => navigate("/negotiation")}
                  className="h-11 px-5 rounded-xl bg-white text-[#2563EB] hover:bg-white/90 text-sm font-semibold transition-all flex items-center gap-2 shadow-lg"
                >
                  <Sparkles className="h-4 w-4" />
                  AI Negotiation
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Statistics Cards Grid ── */}
        {healthLoading ? (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
                <CardHeader className="pb-3"><Skeleton className="h-4 w-20 rounded-lg" /></CardHeader>
                <CardContent><Skeleton className="h-8 w-24 rounded-lg" /></CardContent>
              </Card>
            ))}
          </div>
        ) : financialHealth ? (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={Landmark}
              label="Total Debt"
              value={formatCurrency(totalDebt)}
              trend={loanCount > 0 ? `${loanCount} loans` : undefined}
              color="bg-gradient-to-br from-[#EF4444] to-[#DC2626]"
              delay={0.1}
            />
            <StatCard
              icon={Wallet}
              label="Monthly EMI"
              value={formatCurrency(totalEMI)}
              trend={`${(emiRatio / 100).toFixed(1)}% of income`}
              trendUp={emiRatio > 5000}
              color="bg-gradient-to-br from-[#F59E0B] to-[#D97706]"
              delay={0.2}
            />
            <StatCard
              icon={PiggyBank}
              label="Monthly Surplus"
              value={formatCurrency(Math.abs(monthlySurplus))}
              trend={monthlySurplus >= 0 ? "Positive" : "Deficit"}
              trendUp={monthlySurplus >= 0}
              color="bg-gradient-to-br from-[#10B981] to-[#059669]"
              delay={0.3}
            />
            <StatCard
              icon={Activity}
              label="Stress Level"
              value={stressLevel.charAt(0).toUpperCase() + stressLevel.slice(1)}
              color="bg-gradient-to-br from-[#7C3AED] to-[#6D28D9]"
              delay={0.4}
            />
          </div>
        ) : null}

        {/* ── Financial Health + AI Insights Row ── */}
        {financialHealth ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Health Score Circle */}
            <motion.div variants={item} className="lg:col-span-1">
              <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm h-full">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold text-foreground">Financial Health</CardTitle>
                  <CardDescription>Your overall debt health score</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center pb-6">
                  <CircularHealthScore score={healthScore} size={160} />
                  <div className="mt-4 flex items-center gap-2">
                    {getStressBadge(stressLevel)}
                    <span className="text-xs text-muted-foreground">• Updated now</span>
                  </div>
                  <div className="w-full mt-5 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">EMI Ratio</span>
                      <span className="font-semibold text-foreground">{(emiRatio / 100).toFixed(1)}%</span>
                    </div>
                    <Progress
                      value={Math.min((emiRatio / 100) * 2, 100)}
                      className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#334155] [&>div]:bg-gradient-to-r [&>div]:from-[#10B981] [&>div]:to-[#3B82F6]"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* AI Insights */}
            <motion.div variants={item} className="lg:col-span-2">
              <Card className="rounded-2xl border border-[#7C3AED]/20 dark:border-[#8B5CF6]/20 shadow-sm overflow-hidden h-full">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#10B981]" />
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] flex items-center justify-center pulse-glow">
                      <Sparkles className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-semibold text-foreground">AI Insights</CardTitle>
                      <CardDescription>Smart analysis of your financial situation</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#334155]/30 border border-[#E2E8F0] dark:border-[#334155]">
                      <p className="text-xs text-muted-foreground mb-1">Risk Level</p>
                      <p className="text-lg font-bold text-foreground capitalize">{stressLevel}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#334155]/30 border border-[#E2E8F0] dark:border-[#334155]">
                      <p className="text-xs text-muted-foreground mb-1">Est. Savings Opportunity</p>
                      <p className="text-lg font-bold text-[#10B981]">
                        {formatCurrency(Math.round(totalDebt * 0.3))}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#334155]/30 border border-[#E2E8F0] dark:border-[#334155]">
                      <p className="text-xs text-muted-foreground mb-1">Confidence Score</p>
                      <p className="text-lg font-bold text-[#2563EB]">{Math.min(85 + Math.round(healthScore / 10), 98)}%</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => navigate("/settlement")}
                    className="w-full rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20 h-11"
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    View Full AI Recommendation
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        ) : null}

        {/* ── Quick Actions ── */}
        <motion.div variants={item}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">Quick Actions</h2>
          </div>
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <QuickActionCard
              icon={Plus}
              label="Add Loan"
              desc="Register a new loan account"
              onClick={() => navigate("/loans")}
              gradient="bg-gradient-to-br from-[#2563EB] to-[#3B82F6]"
            />
            <QuickActionCard
              icon={TrendingDown}
              label="AI Settlement"
              desc="Get AI-powered recommendation"
              onClick={() => navigate("/settlement")}
              gradient="bg-gradient-to-br from-[#7C3AED] to-[#6D28D9]"
            />
            <QuickActionCard
              icon={FileText}
              label="Negotiation"
              desc="Generate lender letter"
              onClick={() => navigate("/negotiation")}
              gradient="bg-gradient-to-br from-[#10B981] to-[#059669]"
            />
            <QuickActionCard
              icon={Lightbulb}
              label="Guidance"
              desc="Personalized financial tips"
              onClick={() => navigate("/guidance")}
              gradient="bg-gradient-to-br from-[#F59E0B] to-[#D97706]"
            />
          </div>
        </motion.div>

        {/* ── Financial Profile Section ── */}
        <motion.div variants={item}>
          {profileLoading ? (
            <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
              <CardHeader className="pb-3"><Skeleton className="h-5 w-32 rounded-lg" /></CardHeader>
              <CardContent><Skeleton className="h-8 w-48 rounded-lg" /></CardContent>
            </Card>
          ) : !profile ? (
            <Card className="rounded-2xl border border-[#F59E0B]/30 dark:border-[#F59E0B]/20 bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] dark:from-[#1E293B] dark:to-[#1E293B]">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
                    <UserCircle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-semibold text-[#92400E] dark:text-[#FBBF24]">
                      Financial Profile Required
                    </CardTitle>
                    <CardDescription className="text-[#A16207] dark:text-[#F59E0B]/70">
                      Set up your income info to unlock all features.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ProfileFormDialog
                  open={profileDialogOpen}
                  onOpenChange={setProfileDialogOpen}
                  profile={null}
                />
              </CardContent>
            </Card>
          ) : (
            <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] flex items-center justify-center">
                      <UserCircle className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-semibold text-foreground">Financial Profile</CardTitle>
                      <CardDescription>Your income and expense information</CardDescription>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setProfileDialogOpen(true)}
                    className="rounded-xl h-9"
                  >
                    Edit
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 sm:grid-cols-3">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#334155]/30 border border-[#E2E8F0] dark:border-[#334155]">
                    <p className="text-xs text-muted-foreground mb-1">Monthly Income</p>
                    <p className="text-xl font-bold text-foreground">₹{(profile.monthlyIncome / 100).toFixed(0)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#334155]/30 border border-[#E2E8F0] dark:border-[#334155]">
                    <p className="text-xs text-muted-foreground mb-1">Monthly Expenses</p>
                    <p className="text-xl font-bold text-foreground">₹{(profile.monthlyExpenses / 100).toFixed(0)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#334155]/30 border border-[#E2E8F0] dark:border-[#334155]">
                    <p className="text-xs text-muted-foreground mb-1">Employment Status</p>
                    <p className="text-xl font-bold text-foreground capitalize">{profile.employmentStatus}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          {profile && (
            <ProfileFormDialog
              open={profileDialogOpen}
              onOpenChange={setProfileDialogOpen}
              profile={profile}
            />
          )}
        </motion.div>

        {/* ── Debt Summary ── */}
        {financialHealth && (
          <motion.div variants={item}>
            <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6] flex items-center justify-center">
                    <BarChart3 className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-semibold text-foreground">Debt Summary</CardTitle>
                    <CardDescription>Overview of your total outstanding debt</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#EF4444]/5 to-[#DC2626]/5 dark:from-[#EF4444]/10 dark:to-[#DC2626]/10 border border-[#EF4444]/10 dark:border-[#EF4444]/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Landmark className="h-4 w-4 text-[#EF4444]" />
                      <p className="text-xs text-muted-foreground">Total Outstanding Debt</p>
                    </div>
                    <p className="text-2xl font-bold text-foreground">{formatCurrency(totalDebt)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#F59E0B]/5 to-[#D97706]/5 dark:from-[#F59E0B]/10 dark:to-[#D97706]/10 border border-[#F59E0B]/10 dark:border-[#F59E0B]/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Wallet className="h-4 w-4 text-[#F59E0B]" />
                      <p className="text-xs text-muted-foreground">Total Monthly EMI</p>
                    </div>
                    <p className="text-2xl font-bold text-foreground">{formatCurrency(totalEMI)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#2563EB]/5 to-[#7C3AED]/5 dark:from-[#3B82F6]/10 dark:to-[#8B5CF6]/10 border border-[#2563EB]/10 dark:border-[#3B82F6]/20">
                    <div className="flex items-center gap-2 mb-2">
                      <CreditCard className="h-4 w-4 text-[#2563EB]" />
                      <p className="text-xs text-muted-foreground">Number of Loans</p>
                    </div>
                    <p className="text-2xl font-bold text-foreground">{loanCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ── Next Steps ── */}
        <motion.div variants={item}>
          <Card className="rounded-2xl border border-[#2563EB]/20 dark:border-[#3B82F6]/20 shadow-sm bg-gradient-to-br from-[#EFF6FF] to-[#F8FAFC] dark:from-[#1E3A5F]/30 dark:to-[#1E293B]">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] flex items-center justify-center">
                  <Target className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold text-[#1E40AF] dark:text-[#93C5FD]">
                    Your Path to Financial Freedom
                  </CardTitle>
                  <CardDescription className="text-[#1E40AF]/70 dark:text-[#93C5FD]/70">
                    Follow these steps to improve your financial health
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  { step: "1", label: "Set up Profile", desc: "Add income & expenses", icon: UserCircle, done: !!profile },
                  { step: "2", label: "Review Loans", desc: "Verify loan details", icon: CreditCard, done: loanCount > 0 },
                  { step: "3", label: "AI Settlement", desc: "Get recommendations", icon: TrendingDown, done: false },
                  { step: "4", label: "Negotiate", desc: "Generate letters", icon: FileText, done: false },
                  { step: "5", label: "Get Guidance", desc: "Improve finances", icon: Lightbulb, done: false },
                ].map((s, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/70 dark:bg-[#1E293B]/70">
                    <div className={cn(
                      "h-8 w-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0",
                      s.done
                        ? "bg-[#10B981] text-white"
                        : "bg-[#E2E8F0] dark:bg-[#334155] text-muted-foreground"
                    )}>
                      {s.done ? "✓" : s.step}
                    </div>
                    <div className="min-w-0">
                      <p className={cn(
                        "text-sm font-semibold",
                        s.done ? "text-[#10B981]" : "text-foreground"
                      )}>{s.label}</p>
                      <p className="text-xs text-muted-foreground truncate">{s.desc}</p>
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
