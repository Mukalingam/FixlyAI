import Link from "next/link";
import { Sparkles, Menu, X } from "lucide-react";

interface NavbarProps {
  isLoggedIn?: boolean;
}

export function Navbar({ isLoggedIn }: NavbarProps) {
  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/60 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-fixly-600">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-[#38240D]">
              Fixly AI
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/features"
              className="text-[13px] font-medium text-slate-500 hover:text-[#38240D] transition-colors"
            >
              Features
            </Link>
            <Link
              href="/how-it-works"
              className="text-[13px] font-medium text-slate-500 hover:text-[#38240D] transition-colors"
            >
              How It Works
            </Link>
            <Link
              href="/integrations-info"
              className="text-[13px] font-medium text-slate-500 hover:text-[#38240D] transition-colors"
            >
              Integrations
            </Link>
            <Link
              href="/pricing"
              className="text-[13px] font-medium text-slate-500 hover:text-[#38240D] transition-colors"
            >
              Pricing
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-fixly-600 px-4 py-2 text-sm font-medium text-white hover:bg-fixly-700 transition-colors"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-slate-600 hover:text-[#38240D] transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-fixly-600 px-4 py-2 text-sm font-medium text-white hover:bg-fixly-700 transition-colors"
              >
                Start free trial
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
