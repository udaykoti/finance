import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import {
  Bell,
  CheckCheck,
  Loader2,
  CreditCard,
  TrendingDown,
  Mail,
  Lightbulb,
  UserCircle,
  Info,
  ChevronRight,
  BellRing,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

const notificationIcons: Record<string, any> = {
  loan_added: CreditCard,
  settlement_generated: TrendingDown,
  letter_generated: Mail,
  guidance_generated: Lightbulb,
  profile_updated: UserCircle,
  emi_reminder: BellRing,
  info: Info,
};

const notificationColors: Record<string, string> = {
  loan_added: "from-[#2563EB] to-[#3B82F6]",
  settlement_generated: "from-[#7C3AED] to-[#6D28D9]",
  letter_generated: "from-[#10B981] to-[#059669]",
  guidance_generated: "from-[#F59E0B] to-[#D97706]",
  profile_updated: "from-[#2563EB] to-[#7C3AED]",
  emi_reminder: "from-[#EF4444] to-[#DC2626]",
  info: "from-[#64748B] to-[#475569]",
};

function timeAgo(date: Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

export default function NotificationDropdown() {
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);

  const utils = trpc.useUtils();
  const { data: notifications, isLoading } = trpc.notifications.list.useQuery(undefined, {
    enabled: open,
  });
  const { data: unreadData } = trpc.notifications.getUnreadCount.useQuery();
  const unreadCount = unreadData ?? 0;

  const markReadMutation = trpc.notifications.markRead.useMutation({
    onSuccess: () => {
      utils.notifications.list.invalidate();
      utils.notifications.getUnreadCount.invalidate();
    },
  });

  const markAllReadMutation = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => {
      utils.notifications.list.invalidate();
      utils.notifications.getUnreadCount.invalidate();
    },
  });

  const handleNotificationClick = (notification: any) => {
    if (!notification.read) {
      markReadMutation.mutate({ id: notification.id });
    }
    if (notification.link) {
      navigate(notification.link);
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="h-9 w-9 rounded-xl bg-[#F1F5F9] dark:bg-[#334155]/50 hover:bg-[#E2E8F0] dark:hover:bg-[#334155] transition-colors flex items-center justify-center relative">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[#EF4444] ring-2 ring-white dark:ring-[#0F172A] flex items-center justify-center"
              >
                <span className="text-[10px] font-bold text-white leading-none">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[380px] p-0 rounded-2xl border-[#E2E8F0] dark:border-[#334155] shadow-2xl overflow-hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#10B981]" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-foreground" />
            <h3 className="font-semibold text-sm text-foreground">Notifications</h3>
            {unreadCount > 0 && (
              <span className="text-[10px] font-semibold text-white bg-[#2563EB] px-1.5 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
              className="text-xs text-[#2563EB] hover:text-[#1D4ED8] font-medium flex items-center gap-1 transition-colors"
            >
              <CheckCheck className="h-3 w-3" />
              Mark all read
            </button>
          )}
        </div>

        {/* Notifications List */}
        <ScrollArea className="max-h-[400px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : notifications && notifications.length > 0 ? (
            <div className="pb-2">
              {notifications.map((notification: any, index: number) => {
                const Icon = notificationIcons[notification.type] || Info;
                const gradient = notificationColors[notification.type] || notificationColors.info;
                return (
                  <motion.button
                    key={notification.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    onClick={() => handleNotificationClick(notification)}
                    className={cn(
                      "w-full text-left px-5 py-3.5 flex items-start gap-3 transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] border-b border-[#E2E8F0]/50 dark:border-[#334155]/50 last:border-0",
                      !notification.read && "bg-[#EFF6FF] dark:bg-[#1E3A5F]/20"
                    )}
                  >
                    <div className={cn(
                      "h-8 w-8 rounded-lg bg-gradient-to-br flex items-center justify-center shrink-0 mt-0.5",
                      gradient
                    )}>
                      <Icon className="h-3.5 w-3.5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn(
                          "text-sm leading-snug",
                          !notification.read ? "font-semibold text-foreground" : "text-muted-foreground"
                        )}>
                          {notification.title}
                        </p>
                        <span className="text-[10px] text-muted-foreground shrink-0 pt-0.5">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>
                      {notification.link && (
                        <div className="flex items-center gap-0.5 mt-1.5 text-[10px] font-medium text-[#2563EB]">
                          View <ChevronRight className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                    {!notification.read && (
                      <span className="h-2 w-2 rounded-full bg-[#2563EB] shrink-0 mt-2" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <div className="h-12 w-12 rounded-2xl bg-[#F1F5F9] dark:bg-[#334155]/50 flex items-center justify-center mb-3">
                <BellRing className="h-6 w-6 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">No notifications yet</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Notifications will appear here when you add loans, generate settlements, or create letters.
              </p>
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
