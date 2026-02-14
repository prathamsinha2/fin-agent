"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import {
  Receipt,
  CreditCard,
  BarChart3,
  Bot,
  Settings,
  LogOut,
} from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { FinTrackLogo } from "@/components/ui/fintrack-logo";

const navItems = [
  { icon: BarChart3, label: "Analytics", path: "/dashboard/analytics" },
  { icon: Receipt, label: "Transactions", path: "/dashboard/transactions" },
  { icon: CreditCard, label: "Subscriptions", path: "/dashboard/subscriptions" },
  { icon: Bot, label: "AI Agent", path: "/dashboard/ai-chat" },
  { icon: Settings, label: "Settings", path: "/dashboard/settings" },
];

interface SidebarProps {
  user: {
    firstName: string | null;
    lastName: string | null;
    email: string;
    imageUrl: string;
  };
  children: ReactNode;
}

export function Sidebar({ user, children }: SidebarProps) {
  const pathname = usePathname();
  const { signOut } = useClerk();

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || "User";
  const initials =
    [user.firstName?.[0], user.lastName?.[0]].filter(Boolean).join("") || "U";

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-border/50 bg-sidebar p-4 shrink-0">
        <Link href="/" className="flex items-center gap-2 px-3 mb-8">
          <FinTrackLogo size={40} />
          <span className="text-lg font-bold text-foreground">FinTrack</span>
        </Link>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={active ? "nav-item-active" : "nav-item"}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border/50 pt-4 mt-4">
          <div className="flex items-center gap-3 px-3 mb-3">
            <Avatar>
              <AvatarImage src={user.imageUrl} alt={displayName} />
              <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {displayName}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user.email}
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut({ redirectUrl: "/" })}
            className="nav-item text-destructive hover:text-destructive w-full"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-sidebar border-t border-border/50 backdrop-blur-xl">
        <nav className="flex items-center justify-around h-16">
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className="flex flex-col items-center gap-1 px-3 py-1"
              >
                <item.icon
                  className={`w-5 h-5 ${active ? "text-primary" : "text-muted-foreground"}`}
                />
                <span
                  className={`text-[10px] ${active ? "text-primary font-medium" : "text-muted-foreground"}`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main */}
      <main className="flex-1 overflow-auto pb-20 lg:pb-0">{children}</main>
    </div>
  );
}
