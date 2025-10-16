import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SuccessAnimationProps {
  message?: string;
  className?: string;
}

export function SuccessAnimation({ message, className }: SuccessAnimationProps) {
  return (
    <div className={cn(
      "flex flex-col items-center justify-center gap-3 animate-in fade-in zoom-in duration-300",
      className
    )}>
      <div className="relative">
        <div className="absolute inset-0 animate-ping rounded-full bg-green-400 opacity-75" />
        <CheckCircle2 className="relative h-16 w-16 text-green-600 animate-in zoom-in duration-500" />
      </div>
      {message && (
        <p className="text-sm font-medium text-green-700 animate-in slide-in-from-bottom-2 duration-500">
          {message}
        </p>
      )}
    </div>
  );
}
