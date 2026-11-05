"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, LogIn, GraduationCap, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { useApp } from "@/lib/store";

interface NavbarProps {
  onLoginClick: () => void;
}

export function Navbar({ onLoginClick }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const user = useApp((s) => s.user);
  const setView = useApp((s) => s.setView);

  const navItems = [
    { label: "About", href: "#about" },
    { label: "Programs", href: "#programs" },
    { label: "Network", href: "#network" },
    { label: "Stories", href: "#testimonials" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-mta-blue/10 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          onClick={() => setView("LANDING")}
          className="flex items-center"
          aria-label="Midlands Tutoring Academy home"
        >
          <Logo size={44} />
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3 py-2 text-sm font-medium text-foreground/70 hover:text-mta-red transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <a
            href="tel:+27835550188"
            className="flex items-center gap-2 text-sm font-medium text-foreground/70 hover:text-mta-blue"
          >
            <Phone className="size-4" />
            <span className="hidden lg:inline">Mr. Ashiq</span>
          </a>
          {user ? (
            <Button onClick={() => setView("PORTAL")} className="bg-mta-blue hover:bg-mta-blue-deep">
              <GraduationCap className="size-4" /> My Portal
            </Button>
          ) : (
            <Button
              onClick={onLoginClick}
              className="bg-mta-red hover:bg-mta-red-deep text-white"
            >
              <LogIn className="size-4" /> Login
            </Button>
          )}
        </div>

        <button
          className="md:hidden inline-flex items-center justify-center rounded-md p-2 text-foreground"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-mta-blue/10 bg-white"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-mta-blue/5 hover:text-mta-blue"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-2">
                <Button
                  onClick={() => {
                    setOpen(false);
                    onLoginClick();
                  }}
                  className="bg-mta-red hover:bg-mta-red-deep text-white w-full"
                >
                  <LogIn className="size-4" /> Login
                </Button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
