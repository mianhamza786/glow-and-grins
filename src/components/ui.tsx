import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("glass-panel rounded-2xl p-5 md:p-6 shadow-[0_10px_40px_rgba(154,61,90,0.06)]", className)}>
      {children}
    </div>
  );
}

export function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-5">
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
    </div>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-ink/80">{children}</label>;
}

const fieldClass =
  "w-full rounded-xl border border-line bg-white/90 px-3.5 py-2.5 text-ink outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className, value, ...rest } = props;
  // Keep controlled inputs stable — never pass value={undefined}.
  const normalized =
    value === undefined
      ? rest
      : { ...rest, value: value === null || Number.isNaN(value as number) ? "" : value };
  return <input className={cn(fieldClass, className)} {...normalized} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, children, ...rest } = props;
  return (
    <select className={cn(fieldClass, className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea className={cn(fieldClass, "min-h-24 resize-y", className)} {...rest} />;
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const variants = {
    primary:
      "bg-gradient-to-r from-rose to-rose-dark text-white shadow-sm hover:brightness-105",
    secondary:
      "bg-white text-ink border border-line hover:border-gold/50 hover:bg-blush/40",
    ghost: "bg-transparent text-muted hover:text-ink hover:bg-blush/40",
    danger: "bg-danger/90 text-white hover:bg-danger",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white/70 p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-2 font-display text-2xl text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Badge({
  children,
  tone = "rose",
}: {
  children: React.ReactNode;
  tone?: "rose" | "gold" | "success" | "warning" | "danger";
}) {
  const tones = {
    rose: "bg-blush text-rose-dark",
    gold: "bg-gold/15 text-gold-deep",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    danger: "bg-danger/10 text-danger",
  };
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone])}>
      {children}
    </span>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-white/40 px-4 py-10 text-center text-sm text-muted">
      {message}
    </div>
  );
}
