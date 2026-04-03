"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  GitCompare,
  Brain,
  Settings,
} from "lucide-react";
import { LogoHeader } from "./LogoHeader";

/* ── Navigation Configuration ────────────────────────────────────────────── */

interface NavItem {
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  path: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Posts", icon: FileText, path: "/posts" },
  { label: "Compare", icon: GitCompare, path: "/compare" },
  { label: "AI Analysis", icon: Brain, path: "/analyze" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

/* ── Sidebar Component ───────────────────────────────────────────────────── */

export function Sidebar() {
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <nav
      className="sidebar-desktop fixed top-0 left-0 h-dvh z-40 flex flex-col bg-bg-card border-r border-border select-none"
      style={{
        width: isExpanded
          ? "var(--spacing-sidebar-expanded)"
          : "var(--spacing-sidebar-collapsed)",
        transition: "width 250ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      {/* ── Brand / Logo ──────────────────────────────────────────────── */}
      <div className="flex items-center h-16 px-3 border-b border-border flex-shrink-0 overflow-hidden">
        {!isExpanded ? (
          <div className="flex-shrink-0 size-10 rounded-lg bg-laser/10 flex items-center justify-center">
            <span className="font-heading font-bold text-sm text-laser">IC</span>
          </div>
        ) : (
          <LogoHeader width={210} height={52} />
        )}
      </div>

      {/* ── Navigation Items ──────────────────────────────────────────── */}
      <div className="flex-1 py-3 flex flex-col gap-1 px-2 overflow-y-auto overflow-x-hidden">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.path === "/"
              ? pathname === "/"
              : pathname.startsWith(item.path);

          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              href={item.path}
              className="group relative flex items-center rounded-lg overflow-hidden"
              style={{
                minHeight: "44px",
                padding: "0 14px",
                gap: "12px",
                background: isActive
                  ? "rgba(255, 51, 51, 0.06)"
                  : "transparent",
                color: isActive
                  ? "var(--color-laser-bright)"
                  : "var(--color-text-secondary)",
                transition:
                  "background 150ms ease, color 150ms ease",
              }}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active indicator bar */}
              {isActive && <div className="nav-active-indicator" />}

              {/* Icon — always visible */}
              <div
                className="flex-shrink-0 flex items-center justify-center"
                style={{ width: "20px", height: "20px" }}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
              </div>

              {/* Label — only visible when expanded */}
              <span
                className="text-sm font-medium whitespace-nowrap overflow-hidden"
                style={{
                  opacity: isExpanded ? 1 : 0,
                  transform: isExpanded
                    ? "translateX(0)"
                    : "translateX(-8px)",
                  transition:
                    "opacity 200ms ease 50ms, transform 200ms cubic-bezier(0.16,1,0.3,1) 50ms",
                }}
              >
                {item.label}
              </span>

              {/* Hover highlight (non-active items) */}
              {!isActive && (
                <div
                  className="absolute inset-0 rounded-lg bg-white/0 group-hover:bg-white/[0.03] transition-colors duration-150"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </div>

      {/* ── Bottom Section ────────────────────────────────────────────── */}
      <div className="flex-shrink-0 border-t border-border px-4 py-3 overflow-hidden">
        <div
          className="flex items-center gap-2 whitespace-nowrap"
          style={{
            opacity: isExpanded ? 0.5 : 0,
            transition: "opacity 200ms ease",
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-purple" />
          <span className="text-[11px] text-text-tertiary font-mono">
            Powered by Claude
          </span>
        </div>

        {/* Collapsed: show a tiny dot to hint at content */}
        <div
          className="flex justify-center"
          style={{
            opacity: isExpanded ? 0 : 0.3,
            height: isExpanded ? 0 : "auto",
            overflow: "hidden",
            transition: "opacity 200ms ease",
          }}
        >
          <div className="w-1 h-1 rounded-full bg-purple" />
        </div>
      </div>
    </nav>
  );
}
