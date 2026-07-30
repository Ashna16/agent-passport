import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
  padding?: "none" | "md" | "lg";
};

export function Card({ children, className = "", padding = "lg" }: CardProps) {
  const pad =
    padding === "none" ? "" : padding === "lg" ? "p-6" : "px-6 py-5";

  return (
    <div className={`ap-card ${pad} ${className}`.trim()}>{children}</div>
  );
}

type CardHeaderProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

export function CardHeader({ title, description, action }: CardHeaderProps) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="ap-section-title">{title}</h2>
        {description ? <p className="mt-1 ap-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0 pt-0.5">{action}</div> : null}
    </div>
  );
}
