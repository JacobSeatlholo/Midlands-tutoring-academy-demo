"use client";

import { useState } from "react";
import { Navbar } from "@/components/mta/Navbar";
import { Footer } from "@/components/mta/Footer";
import { Landing } from "@/components/mta/Landing";
import { LoginModal } from "@/components/mta/LoginModal";
import { ParentPortal } from "@/components/mta/ParentPortal";
import { TeacherPortal } from "@/components/mta/TeacherPortal";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export default function Home() {
  const [loginOpen, setLoginOpen] = useState(false);
  const user = useApp((s) => s.user);
  const view = useApp((s) => s.view);
  const logout = useApp((s) => s.logout);
  const setView = useApp((s) => s.setView);

  // On SSR the persisted store hasn't rehydrated yet, so user is null → we render the Landing.
  // That matches the first client render (also null), then a re-render happens after hydration
  // if there was a saved session, switching to the portal. No hydration mismatch.
  const inPortal = !!user && view === "PORTAL";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar onLoginClick={() => setLoginOpen(true)} />

      {inPortal && (
        <div className="bg-mta-cream border-b border-mta-blue/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="rounded-full bg-mta-blue text-white px-2.5 py-0.5 font-semibold uppercase tracking-wider shrink-0">
                {user!.role === "TEACHER" ? "Teacher" : user!.role === "ADMIN" ? "Admin" : "Parent"}
              </span>
              <span className="text-foreground/70 truncate">
                Signed in as <span className="font-medium text-foreground">{user!.name}</span> · {user!.email}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("LANDING")}
                className="text-mta-blue-deep hover:bg-mta-blue/10"
              >
                View site
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="text-mta-red hover:bg-mta-red/10"
              >
                <LogOut className="size-3.5" /> Sign out
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1">
        {!user || view === "LANDING" ? (
          <Landing onLoginClick={() => setLoginOpen(true)} />
        ) : user.role === "TEACHER" || user.role === "ADMIN" ? (
          <TeacherPortal />
        ) : (
          <ParentPortal />
        )}
      </div>

      <Footer />

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
