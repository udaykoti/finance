import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Mail, Copy, Check, Download, Sparkles, FileText, MessageCircle, Clock } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

type LetterType = "settlement_request" | "negotiation_email" | "hardship_letter";

const letterTypes: { value: LetterType; label: string; description: string; icon: any }[] = [
  { value: "settlement_request", label: "Settlement Request Letter", description: "Formal letter proposing a one-time settlement payment", icon: FileText },
  { value: "negotiation_email", label: "Negotiation Email", description: "Professional email to negotiate settlement terms", icon: MessageCircle },
  { value: "hardship_letter", label: "Hardship Letter", description: "Explain your financial difficulties and request settlement", icon: Mail },
];

export default function Negotiation() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedLoanId, setSelectedLoanId] = useState<string>("");
  const [selectedLetterType, setSelectedLetterType] = useState<LetterType>("settlement_request");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const { data: loans, isLoading: loansLoading } = trpc.loans.list.useQuery();
  const { data: letters, isLoading: lettersLoading } = trpc.negotiation.getHistory.useQuery(
    { loanId: selectedLoanId ? parseInt(selectedLoanId) : undefined },
    { enabled: !!selectedLoanId }
  );

  const generateLetter = trpc.negotiation.generateLetter.useMutation({
    onSuccess: () => {
      toast.success("Negotiation letter generated successfully");
      utils.negotiation.getHistory.invalidate();
    },
    onError: (error) => {
      const msg = error.message || "";

      if (msg.includes("Borrower profile not found")) {
        toast.error("Please set up your Financial Profile on the Dashboard first", {
          action: { label: "Go to Dashboard", onClick: () => navigate("/dashboard") },
          duration: 6000,
        });
      } else if (msg.includes("No settlement recommendation found")) {
        toast.error("Please generate a Settlement Recommendation for this loan first", {
          action: { label: "Go to Settlement", onClick: () => navigate("/settlement") },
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
        toast.error(msg || "Failed to generate letter");
      }
    },
  });

  const handleGenerate = () => {
    if (!selectedLoanId) {
      toast.error("Please select a loan first");
      return;
    }
    generateLetter.mutate({ loanId: parseInt(selectedLoanId), letterType: selectedLetterType });
  };

  const handleCopy = (text: string, id: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownload = (text: string, filename: string) => {
    const el = document.createElement("a");
    el.href = "data:text/plain;charset=utf-8," + encodeURIComponent(text);
    el.download = filename;
    el.style.display = "none";
    document.body.appendChild(el);
    el.click();
    document.body.removeChild(el);
    toast.success("Downloaded successfully");
  };

  if (!user) return null;

  const selectedLoan = loans?.find((l) => l.id === parseInt(selectedLoanId));

  return (
    <DashboardLayout>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        {/* Header */}
        <motion.div variants={item}>
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center shadow-lg shadow-green-500/20">
              <Mail className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">Negotiation Letters</h1>
              <p className="text-muted-foreground mt-0.5">Generate professional settlement and negotiation letters tailored to your lender</p>
            </div>
          </div>
        </motion.div>

        {/* Loan & Letter Selection */}
        <motion.div variants={item}>
          <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center">
                  <FileText className="h-4 w-4 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold text-foreground">Select Loan & Letter Type</CardTitle>
                  <CardDescription>Choose a loan and the type of letter you want to generate</CardDescription>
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
                          {loan.lenderName} - {loan.loanType}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div>
                    <label className="text-sm font-medium text-foreground">Letter Type</label>
                    <div className="grid gap-3 mt-2 md:grid-cols-3">
                      {letterTypes.map((type) => (
                        <button
                          key={type.value}
                          onClick={() => setSelectedLetterType(type.value)}
                          className={cn(
                            "p-4 rounded-xl border-2 text-left transition-all duration-200",
                            selectedLetterType === type.value
                              ? "border-[#10B981] bg-[#10B981]/5 shadow-sm"
                              : "border-[#E2E8F0] dark:border-[#334155] hover:border-[#10B981]/50 bg-white dark:bg-[#1E293B]"
                          )}
                        >
                          <div className={cn(
                            "h-8 w-8 rounded-lg flex items-center justify-center mb-2",
                            selectedLetterType === type.value
                              ? "bg-gradient-to-br from-[#10B981] to-[#059669]"
                              : "bg-[#F1F5F9] dark:bg-[#334155]/50"
                          )}>
                            <type.icon className={cn("h-4 w-4", selectedLetterType === type.value ? "text-white" : "text-muted-foreground")} />
                          </div>
                          <div className="font-semibold text-sm text-foreground">{type.label}</div>
                          <div className="text-xs text-muted-foreground mt-1">{type.description}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    onClick={handleGenerate}
                    disabled={!selectedLoanId || generateLetter.isPending}
                    className="w-full h-12 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white shadow-lg shadow-green-500/20 hover:shadow-green-500/30 text-base"
                  >
                    {generateLetter.isPending ? (
                      <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Generating...</>
                    ) : (
                      <><Sparkles className="mr-2 h-5 w-5" /> Generate Letter</>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                    <FileText className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground mb-4">No loans found</p>
                  <Button variant="outline" onClick={() => navigate("/loans")} className="rounded-xl">Add a Loan First</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Letters Display */}
        {selectedLoanId && (
          <motion.div variants={item}>
            <Tabs defaultValue="generate" className="w-full">
              <TabsList className="grid w-full grid-cols-2 rounded-xl bg-[#F1F5F9] dark:bg-[#334155]/50 p-1">
                <TabsTrigger value="generate" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-[#1E293B] data-[state=active]:shadow-sm">
                  <Sparkles className="h-4 w-4 mr-2" /> Generated Letters
                </TabsTrigger>
                <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-[#1E293B] data-[state=active]:shadow-sm">
                  <Clock className="h-4 w-4 mr-2" /> History
                </TabsTrigger>
              </TabsList>

              <TabsContent value="generate" className="space-y-4 mt-4">
                {lettersLoading ? (
                  <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
                    <CardContent className="flex items-center justify-center py-16">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </CardContent>
                  </Card>
                ) : letters && letters.length > 0 ? (
                  <div className="space-y-4">
                    {letters.map((letter) => (
                      <Card key={letter.id} className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#10B981] to-[#059669]" />
                        <CardHeader className="pb-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center">
                                <FileText className="h-4 w-4 text-white" />
                              </div>
                              <div>
                                <CardTitle className="text-lg font-semibold text-foreground">{letterTypes.find((t) => t.value === (letter.letterType as LetterType))?.label}</CardTitle>
                                <CardDescription>Generated on {new Date(letter.createdAt).toLocaleDateString()}</CardDescription>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => handleCopy(letter.letterContent, letter.id)} className="rounded-lg h-9">
                                {copiedId === letter.id ? <><Check className="mr-1.5 h-4 w-4" /> Copied</> : <><Copy className="mr-1.5 h-4 w-4" /> Copy</>}
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => handleDownload(letter.letterContent, `${letter.lenderName}-${letter.letterType}.txt`)} className="rounded-lg h-9">
                                <Download className="mr-1.5 h-4 w-4" /> Download
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="prose prose-sm max-w-none bg-[#F8FAFC] dark:bg-[#334155]/20 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#334155]">
                            <Streamdown>{letter.letterContent}</Streamdown>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-center px-6">
                      <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#10B981]/10 to-[#059669]/10 flex items-center justify-center mb-4">
                        <FileText className="h-8 w-8 text-[#10B981]/40" />
                      </div>
                      <p className="text-muted-foreground font-medium mb-1">No letters generated yet</p>
                      <p className="text-sm text-muted-foreground/70">Click the button above to generate your first negotiation letter</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="history" className="space-y-4 mt-4">
                {lettersLoading ? (
                  <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
                    <CardContent className="flex items-center justify-center py-16">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </CardContent>
                  </Card>
                ) : letters && letters.length > 0 ? (
                  <div className="space-y-2">
                    {letters.map((letter) => (
                      <Card key={letter.id} className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center">
                              <FileText className="h-4 w-4 text-white" />
                            </div>
                            <div>
                              <p className="font-semibold text-sm text-foreground">{letterTypes.find((t) => t.value === (letter.letterType as LetterType))?.label}</p>
                              <p className="text-xs text-muted-foreground">{new Date(letter.createdAt).toLocaleString()}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-foreground">Proposed: ₹{(letter.proposedAmount / 100).toFixed(0)}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155]">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                      <p className="text-muted-foreground">No history available</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </motion.div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
