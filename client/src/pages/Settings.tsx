import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Key, Check, X, AlertTriangle, Info, ExternalLink } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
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

export default function Settings() {
  const { user } = useAuth();
  const [apiKeyInput, setApiKeyInput] = useState("");

  const utils = trpc.useUtils();
  const { data: keyStatus, isLoading: statusLoading } = trpc.settings.getApiKeyStatus.useQuery();

  const updateKeyMutation = trpc.settings.updateApiKey.useMutation({
    onSuccess: () => {
      toast.success("API key updated successfully");
      setApiKeyInput("");
      utils.settings.getApiKeyStatus.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update API key");
    },
  });

  const clearKeyMutation = trpc.settings.clearApiKey.useMutation({
    onSuccess: () => {
      toast.success("API key cleared");
      utils.settings.getApiKeyStatus.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to clear API key");
    },
  });

  if (!user) return null;

  return (
    <DashboardLayout>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6 max-w-3xl mx-auto">
        {/* Header */}
        <motion.div variants={item}>
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Key className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">Settings</h1>
              <p className="text-muted-foreground mt-0.5">Manage your API keys and application preferences</p>
            </div>
          </div>
        </motion.div>

        {/* API Key Status Card */}
        <motion.div variants={item}>
          <Card className="rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-sm overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2563EB] to-[#7C3AED]" />
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] flex items-center justify-center">
                  <Key className="h-4 w-4 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold text-foreground">AI / LLM API Key</CardTitle>
                  <CardDescription>
                    Configure the API key used for settlement recommendations, negotiation letters, and financial guidance
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Status Indicator */}
              {statusLoading ? (
                <div className="flex items-center gap-3 py-2">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Checking API key status...</span>
                </div>
              ) : (
                <div className={`flex items-center gap-3 p-4 rounded-xl border ${
                  keyStatus?.configured
                    ? "bg-[#F0FDF4] dark:bg-[#10B981]/10 border-[#10B981]/20"
                    : "bg-[#FEF2F2] dark:bg-[#EF4444]/10 border-[#EF4444]/20"
                }`}>
                  {keyStatus?.configured ? (
                    <>
                      <div className="h-9 w-9 rounded-lg bg-[#10B981]/10 flex items-center justify-center">
                        <Check className="h-5 w-5 text-[#10B981]" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#065F46] dark:text-[#10B981]">API Key Configured</p>
                        <p className="text-xs text-[#065F46]/70 dark:text-[#10B981]/70">Your AI features are ready to use</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="h-9 w-9 rounded-lg bg-[#EF4444]/10 flex items-center justify-center">
                        <AlertTriangle className="h-5 w-5 text-[#EF4444]" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]">No API Key Configured</p>
                        <p className="text-xs text-[#991B1B]/70 dark:text-[#FCA5A5]/70">
                          AI features like settlement recommendations, negotiation letters, and financial guidance will not work
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Input Section */}
              <div className="space-y-3">
                <Label htmlFor="api-key" className="text-sm font-medium text-foreground">New API Key</Label>
                <div className="flex gap-3">
                  <Input
                    id="api-key"
                    type="password"
                    placeholder={keyStatus?.configured ? "Enter a new API key to override..." : "Enter your OpenAI / Groq / OpenRouter API key..."}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    className="flex-1 h-11 rounded-xl border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <Button
                    onClick={() => updateKeyMutation.mutate({ apiKey: apiKeyInput })}
                    disabled={!apiKeyInput.trim() || updateKeyMutation.isPending}
                    className="h-11 rounded-xl gradient-primary text-white shadow-lg shadow-blue-500/20 px-6"
                  >
                    {updateKeyMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                    ) : (
                      <><Key className="mr-2 h-4 w-4" /> Save</>
                    )}
                  </Button>
                </div>
                {keyStatus?.configured && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => clearKeyMutation.mutate()}
                    disabled={clearKeyMutation.isPending}
                    className="rounded-xl"
                  >
                    {clearKeyMutation.isPending ? (
                      <><Loader2 className="mr-2 h-3 w-3 animate-spin" /> Clearing...</>
                    ) : (
                      <><X className="mr-2 h-3 w-3" /> Clear current key</>
                    )}
                  </Button>
                )}
              </div>

              {/* Info Box */}
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#EFF6FF] dark:bg-[#2563EB]/10 border border-[#2563EB]/20">
                <Info className="h-5 w-5 text-[#2563EB] shrink-0 mt-0.5" />
                <div className="text-sm text-[#1E40AF] dark:text-[#93C5FD]">
                  <p className="font-semibold mb-1">About API Keys</p>
                  <ul className="space-y-1 list-disc list-inside text-xs">
                    <li>Your API key is stored in memory only and will be lost when the server restarts</li>
                    <li>For persistent configuration, set <code className="bg-[#2563EB]/10 px-1 rounded">OPENAI_API_KEY</code> in your <code className="bg-[#2563EB]/10 px-1 rounded">.env</code> file</li>
                    <li>The key is never exposed to the frontend</li>
                    <li>Free options: <strong>Groq</strong> (groq.com) or <strong>OpenRouter</strong> (openrouter.ai)</li>
                  </ul>
                </div>
              </div>

              {/* Provider Links */}
              <div className="grid gap-3 sm:grid-cols-3">
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#334155]/50 transition-colors"
                >
                  <div className="text-sm font-semibold text-foreground flex-1">OpenAI</div>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                </a>
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#334155]/50 transition-colors"
                >
                  <div className="text-sm font-semibold text-foreground flex-1">Groq <span className="text-xs text-[#10B981] font-normal">(Free)</span></div>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                </a>
                <a
                  href="https://openrouter.ai/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#334155]/50 transition-colors"
                >
                  <div className="text-sm font-semibold text-foreground flex-1">OpenRouter</div>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                </a>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
