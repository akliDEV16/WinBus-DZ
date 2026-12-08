import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "success";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
    {
      primary: "bg-gradient-to-r from-primary to-primary-2 text-primary-fg shadow-lg shadow-primary/25 hover:brightness-110",
      secondary: "bg-surface-2 text-fg hover:bg-border/60",
      ghost: "text-fg hover:bg-surface-2",
      outline: "border border-border bg-surface text-fg hover:border-primary/50 hover:bg-surface-2",
      danger: "bg-danger text-white hover:brightness-110",
      success: "bg-success text-white hover:brightness-110",
    }[variant],
    {
      sm: "h-9 px-3.5 text-sm",
      md: "h-11 px-5 text-sm",
      lg: "h-13 px-7 text-base",
      icon: "h-10 w-10",
    }[size],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean }) {
  return (
    <button className={buttonClasses(variant, size, className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("card p-5", className)} {...props} />;
}

export function Badge({ className, tone = "neutral", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "primary" | "success" | "warning" | "danger" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        {
          neutral: "bg-surface-2 text-muted",
          primary: "bg-primary/12 text-primary",
          success: "bg-success/12 text-success",
          warning: "bg-warning/15 text-warning",
          danger: "bg-danger/12 text-danger",
        }[tone],
        className,
      )}
      {...props}
    />
  );
}

export const inputClasses =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/70 transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-[var(--ring)]";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(inputClasses, className)} {...props} />;
});

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(inputClasses, "min-h-28 resize-y", className)} {...props} />;
});

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...props }, ref) {
  return <select ref={ref} className={cn(inputClasses, "cursor-pointer appearance-auto", className)} {...props} />;
});

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-medium text-fg", className)} {...props} />;
}

export function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor?: string; hint?: string; error?: string | null; children: React.ReactNode }) {
  return (
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Alert({ tone = "primary", className, ...props }: React.HTMLAttributes<HTMLDivElement> & { tone?: "primary" | "success" | "warning" | "danger" }) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "rounded-2xl border px-4 py-3 text-sm",
        {
          primary: "border-primary/25 bg-primary/8 text-fg",
          success: "border-success/30 bg-success/10 text-fg",
          warning: "border-warning/30 bg-warning/10 text-fg",
          danger: "border-danger/30 bg-danger/10 text-fg",
        }[tone],
        className,
      )}
      {...props}
    />
  );
}

export function PageHeader({ title, subtitle, icon, actions }: { title: string; subtitle?: string; icon?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        {icon && <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-2 text-white shadow-lg shadow-primary/30">{icon}</div>}
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted sm:text-base">{subtitle}</p>}
        </div>
      </div>
      {actions}
    </div>
  );
}

export function LineBadge({ code, color, className }: { code: string; color: string; className?: string }) {
  return (
    <span
      className={cn("inline-grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-sm font-bold text-white shadow-sm", className)}
      style={{ backgroundColor: color }}
    >
      {code}
    </span>
  );
}

export function Empty({ icon, text, action }: { icon?: React.ReactNode; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
      {icon}
      <p>{text}</p>
      {action}
    </div>
  );
}
