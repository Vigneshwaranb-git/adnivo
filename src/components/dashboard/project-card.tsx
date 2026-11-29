import Link from "next/link";
import { STATUS_LABEL, TYPE_LABEL } from "@/modules/projects/labels";

type Row = { id: string; name: string; description: string | null; type: string; status: string; updatedAt: Date };

export function ProjectRow({ p }: { p: Row }) {
  return (
    <li>
      <Link href={`/studio/projects/${p.id}`} className="flex flex-col gap-1 rounded-xl border border-border bg-white p-4 hover:bg-surface sm:flex-row sm:items-center sm:justify-between">
        <span>
          <span className="block font-semibold text-navy">{p.name}</span>
          {p.description && <span className="block max-w-xl truncate text-sm text-muted">{p.description}</span>}
        </span>
        <span className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-brand-soft px-2 py-1 font-semibold text-navy">{TYPE_LABEL[p.type]}</span>
          <span className="rounded-full border border-border px-2 py-1 text-muted">{STATUS_LABEL[p.status]}</span>
          <time dateTime={p.updatedAt.toISOString()} className="text-muted">
            {p.updatedAt.toLocaleDateString("en-IN", { timeZone: "UTC" })}
          </time>
        </span>
      </Link>
    </li>
  );
}
