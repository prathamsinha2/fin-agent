"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Receipt,
  CreditCard,
  BarChart3,
  Bot,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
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
  const [collapsed, setCollapsed] = useState(false);

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || "User";
  const initials =
    [user.firstName?.[0], user.lastName?.[0]].filter(Boolean).join("") || "U";

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-border/50 bg-sidebar p-4 h-screen sticky top-0 transition-all duration-300 ${
          collapsed ? "w-[72px]" : "w-60"
        }`}
      >
        {/* Header: logo + collapse toggle */}
        <div className={`flex items-center mb-8 ${collapsed ? "justify-center" : "justify-between"}`}>
          <Link
            href="/"
            className={`flex items-center gap-2 ${collapsed ? "" : "px-3"}`}
            title="FinTrack"
          >
            <FinTrackLogo size={collapsed ? 32 : 40} />
            {!collapsed && (
              <span className="text-lg font-bold text-foreground">FinTrack</span>
            )}
          </Link>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-colors"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className="flex items-center justify-center p-2 mb-4 rounded-md text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-colors"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="w-5 h-5" />
          </button>
        )}

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                title={collapsed ? item.label : undefined}
                className={`${active ? "nav-item-active" : "nav-item"} ${
                  collapsed ? "!px-0 justify-center" : ""
                }`}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {!collapsed && (
                  <span className="text-sm font-medium">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border/50 pt-4 mt-4">
          {collapsed ? (
            <div className="flex justify-center" title={displayName}>
              <Avatar className="w-8 h-8">
                <AvatarImage src={user.imageUrl} alt={displayName} />
                <AvatarFallback className="bg-primary/20 text-primary text-[10px] font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>
          ) : (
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
          )}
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
