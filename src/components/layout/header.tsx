"use client";

interface HeaderProps {
  breadcrumb?: string[];
}

export function Header({ breadcrumb = ["Dashboard"] }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center border-b border-slate-200 bg-white/80 backdrop-blur-sm px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm">
        {breadcrumb.map((item, index) => (
          <span key={index} className="flex items-center gap-2">
            {index > 0 && <span className="text-slate-300">/</span>}
            <span
              className={
                index === breadcrumb.length - 1
                  ? "font-medium text-[#38240D]"
                  : "text-slate-500"
              }
            >
              {item}
            </span>
          </span>
        ))}
      </nav>
    </header>
  );
}
