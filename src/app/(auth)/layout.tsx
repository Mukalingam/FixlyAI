"use client";

import { Sparkles } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Left branding panel - hidden on mobile */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#38240D] relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-72 h-72 bg-fixly-600/15 rounded-full blur-[96px]" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-fixly-500/10 rounded-full blur-[96px]" />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-fixly-500/5 rounded-full blur-[64px]" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 bg-fixly-600 rounded-lg">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">
              Fixly AI
            </span>
          </div>

          {/* Center tagline */}
          <div className="flex-1 flex flex-col justify-center max-w-md">
            <h1 className="text-4xl font-semibold text-white leading-tight mb-4">
              Smart IT,
              <br />
              <span className="text-fixly-400">
                Fixed Fast.
              </span>
            </h1>
            <p className="text-slate-400 text-base leading-relaxed">
              Intelligent IT Service Management that classifies, routes, and
              resolves tickets automatically. Get your team back to what matters.
            </p>

            {/* Feature highlights */}
            <div className="mt-10 space-y-4">
              {[
                "Intelligent ticket classification",
                "Automated resolution suggestions",
                "Conversational AI support",
              ].map((feature) => (
                <div key={feature} className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-fixly-400" />
                  <span className="text-slate-300 text-sm">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <p className="text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} Fixly AI. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-6 sm:p-8 bg-white">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
