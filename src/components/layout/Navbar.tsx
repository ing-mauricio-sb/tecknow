"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, Bell, Menu, ArrowRight } from "lucide-react";
import { NAV_LINKS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NavbarMobileDrawer } from "./NavbarMobileDrawer";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <nav
        className={cn(
          "fixed top-0 right-0 left-0 z-50 transition-all duration-300",
          scrolled
            ? "border-b border-white/[0.08] bg-[var(--color-bg-primary)]/78 shadow-[0_18px_60px_rgba(0,0,0,0.22)] backdrop-blur-2xl"
            : "bg-[var(--color-bg-primary)]/12 backdrop-blur-sm"
        )}
        style={{ animationDelay: "0ms" }}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          {/* Logo */}
          <Link href="/" className="group flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-[var(--color-accent)] font-[family-name:var(--font-display)] text-lg font-bold text-white shadow-[0_0_30px_rgba(139,92,246,0.35)] transition-transform duration-300 group-hover:scale-105">
              <span className="absolute inset-0 bg-gradient-to-br from-white/22 via-transparent to-black/20" />
              <span className="relative">K</span>
            </span>
            <span className="flex items-baseline gap-2">
              <span className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--color-text-primary)]">
                TEC<span className="text-[var(--color-accent-text)]">K</span>NOW
              </span>
              <span className="hidden border-l border-white/12 pl-2 font-[family-name:var(--font-mono)] text-[10px] text-[var(--color-text-muted)] sm:inline">
                NEWS
              </span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="glass-subtle hidden items-center gap-1 rounded-lg p-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 font-[family-name:var(--font-ui)] text-sm font-medium text-[var(--color-text-secondary)] transition-all duration-200 hover:bg-white/[0.06] hover:text-[var(--color-text-primary)]"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Link
              href="/buscar"
              className="rounded-lg p-2 text-[var(--color-text-muted)] transition-all duration-200 hover:bg-white/[0.07] hover:text-[var(--color-text-primary)] hover:shadow-[0_0_24px_var(--color-accent-glow)]"
              aria-label="Buscar"
            >
              <Search size={18} />
            </Link>
            <button
              className="hidden rounded-lg p-2 text-[var(--color-text-muted)] transition-all duration-200 hover:bg-white/[0.07] hover:text-[var(--color-text-primary)] sm:block"
              aria-label="Notificaciones"
            >
              <Bell size={18} />
            </button>
            <Link
              href="#newsletter"
              className="group hidden items-center gap-2 rounded-lg bg-white px-4 py-2 font-[family-name:var(--font-ui)] text-sm font-bold text-[var(--color-accent-dark)] shadow-[0_10px_30px_rgba(0,0,0,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_30px_var(--color-accent-glow)] sm:flex"
            >
              Suscribirse
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <button
              className="rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-white/[0.07] hover:text-[var(--color-text-primary)] lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </nav>

      <NavbarMobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}
