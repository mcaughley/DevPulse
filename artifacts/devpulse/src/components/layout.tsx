import React from "react";
import { Link, useLocation } from "wouter";
import { Search, TrendingUp, Activity, Terminal, Target } from "lucide-react";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20 selection:text-primary-foreground">
      <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shadow-sm group-hover:scale-105 transition-transform duration-200">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">DevPulse</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/"
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-muted/80",
                  location === "/" ? "bg-muted text-foreground" : "text-muted-foreground"
                )}
              >
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Search
                </div>
              </Link>
              <Link
                href="/trends"
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-muted/80",
                  location === "/trends" ? "bg-muted text-foreground" : "text-muted-foreground"
                )}
              >
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Trends
                </div>
              </Link>
              <Link
                href="/niches"
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-muted/80",
                  location === "/niches" ? "bg-muted text-foreground" : "text-muted-foreground"
                )}
              >
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Niches
                </div>
              </Link>
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground font-mono bg-muted/50 px-3 py-1.5 rounded-full border">
              <Terminal className="w-3 h-3" />
              v0.1.0-beta
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
