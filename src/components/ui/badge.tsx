import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "warning";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
        {
          "border-transparent bg-fixly-600 text-white": variant === "default",
          "border-transparent bg-slate-100 text-[#38240D]": variant === "secondary",
          "border-transparent bg-red-100 text-red-700": variant === "destructive",
          "text-slate-700 border-slate-200": variant === "outline",
          "border-transparent bg-orange-100 text-orange-700": variant === "success",
          "border-transparent bg-amber-100 text-amber-700": variant === "warning",
        },
        className
      )}
      {...props}
    />
  );
}

export { Badge };
