import type { ComponentProps } from "react";

export function Field({
  label,
  error,
  id,
  ...props
}: { label: string; error?: string } & ComponentProps<"input">) {
  const eid = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? eid : undefined}
        className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy"
        {...props}
      />
      {error && (
        <p id={eid} role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormMessage({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const cls = kind === "error" ? "border-red-300 bg-red-50 text-red-800" : "border-green-300 bg-green-50 text-green-900";
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${cls}`}>
      {children}
    </p>
  );
}
