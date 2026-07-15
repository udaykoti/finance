import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight, TrendingDown, Zap, BarChart3 } from "lucide-react";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { useEffect } from "react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, user, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Navigation */}
      <nav className="border-b border-slate-700/50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            DebtRelief
          </div>
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Sign In
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                Intelligent Debt Settlement & Financial Recovery
              </h1>
              <p className="text-xl text-slate-300">
                AI-powered platform to analyze your financial health, generate settlement strategies, and negotiate with lenders intelligently.
              </p>
            </div>
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              size="lg"
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg gap-2"
            >
              Get Started <ArrowRight className="h-5 w-5" />
            </Button>
          </div>

          <div className="grid gap-4">
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur">
              <div className="flex items-center gap-4 mb-3">
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <TrendingDown className="h-6 w-6 text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold">Smart Settlement Analysis</h3>
              </div>
              <p className="text-slate-300 text-sm">Get AI-powered settlement recommendations based on your financial profile</p>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur">
              <div className="flex items-center gap-4 mb-3">
                <div className="bg-purple-500/20 p-3 rounded-lg">
                  <Zap className="h-6 w-6 text-purple-400" />
                </div>
                <h3 className="text-lg font-semibold">Negotiation Letters</h3>
              </div>
              <p className="text-slate-300 text-sm">Generate professional lender-specific negotiation letters automatically</p>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur">
              <div className="flex items-center gap-4 mb-3">
                <div className="bg-green-500/20 p-3 rounded-lg">
                  <BarChart3 className="h-6 w-6 text-green-400" />
                </div>
                <h3 className="text-lg font-semibold">Financial Health Tracking</h3>
              </div>
              <p className="text-slate-300 text-sm">Monitor your debt stress level, EMI ratio, and financial health score</p>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-slate-800/30 border-t border-slate-700/50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-12 text-center">Powerful Features</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: "Loan Management", desc: "Add and manage all your loan accounts in one place" },
              { title: "Financial Metrics", desc: "Real-time analysis of your financial health and debt stress" },
              { title: "AI Recommendations", desc: "Personalized settlement and negotiation strategies" },
              { title: "Negotiation History", desc: "Track all generated letters and settlement proposals" },
              { title: "Financial Guidance", desc: "Actionable tips to improve your financial situation" },
              { title: "Secure & Private", desc: "Your financial data is encrypted and secure" },
            ].map((feature, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur hover:border-slate-600 transition">
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h2 className="text-3xl font-bold mb-4">Ready to Take Control of Your Debt?</h2>
        <p className="text-xl text-slate-300 mb-8">Start your journey to financial recovery today</p>
        <Button
          onClick={() => (window.location.href = getLoginUrl())}
          size="lg"
          className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg"
        >
          Sign In to Get Started
        </Button>
      </div>
    </div>
  );
}
