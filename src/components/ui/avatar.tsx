import { cn } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string | null;
  alt?: string;
  fallback: string;
  size?: "sm" | "md" | "lg";
}

function Avatar({ src, alt, fallback, size = "md", className, ...props }: AvatarProps) {
  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
  };

  if (src) {
    return (
      <div className={cn("relative rounded-full overflow-hidden", sizeClasses[size], className)} {...props}>
        <img src={src} alt={alt || fallback} className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-full bg-fixly-100 text-fixly-700 font-medium",
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {fallback.charAt(0).toUpperCase()}
    </div>
  );
}

export { Avatar };
