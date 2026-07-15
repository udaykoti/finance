import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { getLoginUrl } from "@/const";
import { useTheme } from "@/contexts/ThemeContext";
import { useIsMobile } from "@/hooks/useMobile";
import {
  LayoutDashboard,
  LogOut,
  Users,
  TrendingDown,
  Mail,
  Lightbulb,
  Moon,
  Sun,
  Bell,
  Search,
  Sparkles,
  PanelLeft,
  CreditCard,
  Settings as SettingsIcon,
} from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import NotificationDropdown from "./NotificationDropdown";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AIChatBox } from "./AIChatBox";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: CreditCard, label: "Loans", path: "/loans" },
  { icon: TrendingDown, label: "Settlement", path: "/settlement" },
  { icon: Mail, label: "Negotiation", path: "/negotiation" },
  { icon: Lightbulb, label: "Guidance", path: "/guidance" },
  { icon: SettingsIcon, label: "Settings", path: "/settings" },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 260;
const MIN_WIDTH = 200;
const MAX_WIDTH = 400;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A]">
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
          <div className="flex flex-col items-center gap-6">
            <div className="h-12 w-12 rounded-2xl gradient-primary flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-center">
              Sign in to continue
            </h1>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Access to this dashboard requires authentication. Continue to launch the login flow.
            </p>
          </div>
          <Button
            onClick={() => {
              window.location.href = getLoginUrl();
            }}
            size="lg"
            className="w-full gradient-primary text-white shadow-lg hover:shadow-xl transition-all rounded-xl h-12"
          >
            Sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const { theme, toggleTheme } = useTheme();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const activeMenuItem = menuItems.find(item => item.path === location);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  const timeOfDay = new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 18 ? "Afternoon" : "Evening";

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="border-r border-[#E2E8F0]/50 dark:border-[#334155]/50 !bg-white dark:!bg-[#1E293B] sidebar-shadow"
          disableTransition={isResizing}
        >
          {/* Logo */}
          <SidebarHeader className="h-16 justify-center px-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              {!isCollapsed && (
                <span className="font-bold text-lg tracking-tight text-foreground">
                  DebtFlow
                </span>
              )}
            </div>
          </SidebarHeader>

          {/* Navigation */}
          <SidebarContent className="gap-0 px-3 py-2">
            <SidebarMenu>
              {menuItems.map(item => {
                const isActive = location === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <button
                      onClick={() => setLocation(item.path)}
                      className={cn(
                        "nav-pill w-full text-left",
                        isActive ? "nav-pill-active" : "text-[#64748B] dark:text-[#94A3B8] hover:text-foreground hover:bg-[#F1F5F9] dark:hover:bg-[#334155]/50"
                      )}
                    >
                      <item.icon className={cn(
                        "h-4.5 w-4.5 shrink-0",
                        isActive ? "text-[#2563EB] dark:text-[#93C5FD]" : ""
                      )} />
                      {!isCollapsed && <span>{item.label}</span>}
                    </button>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarContent>

          {/* User Profile */}
          <SidebarFooter className="p-3 border-t border-[#E2E8F0]/50 dark:border-[#334155]/50">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-[#F1F5F9] dark:hover:bg-[#334155]/50 transition-colors w-full text-left",
                  "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                )}>
                  <Avatar className="h-9 w-9 border-2 border-[#E2E8F0] dark:border-[#334155] shrink-0 ring-2 ring-white dark:ring-[#1E293B]">
                    <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-white">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-semibold truncate leading-none text-foreground">
                      {user?.name || "User"}
                    </p>
                    <p className="text-xs text-[#94A3B8] dark:text-[#64748B] truncate mt-1.5">
                      {user?.email || ""}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl p-2 border-[#E2E8F0] dark:border-[#334155] shadow-xl">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
                <DropdownMenuSeparator className="bg-[#E2E8F0] dark:bg-[#334155]" />
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive rounded-lg"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={cn(
            "absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-[#2563EB]/30 transition-colors",
            isCollapsed ? "hidden" : ""
          )}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {/* Top Bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-xl border-b border-[#E2E8F0]/50 dark:border-[#334155]/50 px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="h-9 w-9 rounded-xl bg-[#F1F5F9] dark:bg-[#334155]/50 hover:bg-[#E2E8F0] dark:hover:bg-[#334155] transition-colors">
              <PanelLeft className="h-4 w-4" />
            </SidebarTrigger>

            {/* Greeting - desktop */}
            {!isMobile && (
              <div className="hidden md:block">
                <p className="text-sm text-muted-foreground">Good {timeOfDay},</p>
                <p className="text-base font-semibold text-foreground -mt-0.5">{user?.name || "User"} 👋</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            {!isMobile && (
              <div className={cn(
                "relative transition-all duration-300",
                searchFocused ? "w-72" : "w-56"
              )}>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  className="h-9 pl-9 rounded-xl bg-[#F1F5F9] dark:bg-[#334155]/50 border-0 focus-visible:ring-2 focus-visible:ring-[#2563EB]/30 text-sm"
                />
              </div>
            )}

            {/* Dark Mode Toggle with Animation */}
            {toggleTheme && (
              <motion.button
                onClick={toggleTheme}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                className="h-9 w-9 rounded-xl bg-[#F1F5F9] dark:bg-[#334155]/50 hover:bg-[#E2E8F0] dark:hover:bg-[#334155] transition-colors flex items-center justify-center relative theme-toggle-glow"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {theme === "dark" ? (
                    <motion.span
                      key="sun"
                      initial={{ rotate: -90, scale: 0, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      exit={{ rotate: 90, scale: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <Sun className="h-4 w-4 text-[#F59E0B]" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon"
                      initial={{ rotate: 90, scale: 0, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      exit={{ rotate: -90, scale: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <Moon className="h-4 w-4 text-[#475569]" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            )}

            {/* Notification Bell with Dropdown */}
            <NotificationDropdown />

            {/* AI Assistant Button - opens chat sheet */}
            <Sheet>
              <SheetTrigger asChild>
                <button className="h-9 rounded-xl gradient-primary text-white text-sm font-medium px-3 flex items-center gap-2 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all">
                  <Sparkles className="h-4 w-4" />
                  {!isMobile && <span>AI Assist</span>}
                </button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[420px] sm:w-[500px] p-0 rounded-l-2xl border-[#E2E8F0] dark:border-[#334155]">
                <SheetHeader className="px-5 pt-5 pb-2">
                  <SheetTitle className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg gradient-primary flex items-center justify-center">
                      <Sparkles className="h-3.5 w-3.5 text-white" />
                    </div>
                    AI Financial Assistant
                  </SheetTitle>
                </SheetHeader>
                <div className="px-4 pb-4 h-[calc(100%-60px)]">
                  <AIChatBox
                    messages={[]}
                    onSendMessage={(msg) => toast.info("Full AI chat coming soon! For now, try the Settlement page for AI-powered recommendations.")}
                    placeholder="Ask about your finances..."
                    emptyStateMessage="Ask me anything about your finances, settlement strategies, or debt management!"
                    suggestedPrompts={[
                      "What's the best settlement strategy for my current situation?",
                      "How can I reduce my monthly expenses?",
                      "Explain my debt stress level",
                    ]}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {/* Mobile Greeting */}
        {isMobile && (
          <div className="px-4 pt-3 pb-1">
            <p className="text-sm text-muted-foreground">Good {timeOfDay},</p>
            <p className="text-lg font-semibold text-foreground -mt-0.5">{user?.name || "User"} 👋</p>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}
