import type { Metadata } from "next";
import Link from "next/link";
import { requireStudioContext } from "@/lib/auth/session";
import { Button, ButtonLink } from "@/components/ui/button";
import { listProjects } from "@/modules/projects/service";
import { libraryFilters, listLibrary } from "@/modules/library/service";

export const metadata: Metadata = { title: "Creative library" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const SOURCE: Record<string, string> = { user_uploaded: "User-provided upload", imported: "Imported", provider_generated: "Provider generated" };

function Thumb({ id, type, mime, name }: { id: string; type: string; mime: string; name: string }) {
  if (type === "static" && mime.startsWith("image/")) {
    // eslint-disable-next-line @next/next/no-img-element -- private, auth-gated route
    return <img src={`/api/outputs/${id}/download?inline=1`} alt={`Preview of ${name}`} loading="lazy" className="aspect-square w-full rounded-lg bg-surface object-contain" />;
  }
  return (
    <span role="img" aria-label="Video" className="flex aspect-square w-full items-center justify-center rounded-lg bg-navy text-3xl text-white">▶</span>
  );
}

export default async function LibraryPage({ searchParams }: { searchParams: SP }) {
  const { actor } = await requireStudioContext();
  const sp = await searchParams;
  const parsed = libraryFilters.safeParse({
    q: one(sp.q),
    projectId: one(sp.project),
    type: one(sp.type),
    range: one(sp.range),
    sort: one(sp.sort),
  });
  const f = parsed.success ? parsed.data : libraryFilters.parse({});
  const view = one(sp.view) === "list" ? "list" : "grid";
  const [items, projectList] = await Promise.all([listLibrary(actor, f), listProjects(actor, { includeArchived: true })]);
  const filtered = Boolean(f.q || f.projectId || f.type || f.range !== "all");
  const sel = "rounded-lg border border-border bg-white px-3 py-2 text-sm";

  return (
    <>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Creative library</h1>
      <p className="mt-1 text-sm text-muted">Every video and design saved to your projects, in one place.</p>

      <form method="get" role="search" className="mt-6 flex flex-wrap items-end gap-2">
        <label><span className="sr-only">Search</span><input name="q" defaultValue={f.q} placeholder="Search files or projects" className={`${sel} w-56`} /></label>
        <label><span className="sr-only">Project</span>
          <select name="project" defaultValue={f.projectId ?? ""} className={sel}>
            <option value="">All projects</option>
            {projectList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label><span className="sr-only">Type</span>
          <select name="type" defaultValue={f.type ?? ""} className={sel}>
            <option value="">Videos and designs</option>
            <option value="video">Videos</option>
            <option value="static">Designs</option>
          </select>
        </label>
        <label><span className="sr-only">Date</span>
          <select name="range" defaultValue={f.range} className={sel}>
            <option value="all">Any time</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </label>
        <label><span className="sr-only">Sort</span>
          <select name="sort" defaultValue={f.sort} className={sel}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
        <label><span className="sr-only">View</span>
          <select name="view" defaultValue={view} className={sel}>
            <option value="grid">Grid</option>
            <option value="list">List</option>
          </select>
        </label>
        <Button type="submit" variant="secondary">Apply</Button>
        {filtered && <ButtonLink href="/studio/library" variant="ghost">Clear</ButtonLink>}
      </form>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-navy">{filtered ? "Nothing matches your filters" : "Your library is empty"}</h2>
          <p className="mt-1 text-sm text-muted">
            {filtered ? "Try different search terms or clear the filters." : "Finished videos and designs you import into a project appear here."}
          </p>
          {!filtered && <ButtonLink href="/studio/projects" className="mt-4">Go to projects</ButtonLink>}
        </div>
      ) : view === "grid" ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((i) => (
            <li key={i.id} className="rounded-xl border border-border bg-white p-3">
              <Link href={`/studio/library/${i.id}`} className="block">
                <Thumb id={i.id} type={i.outputType} mime={i.mimeType} name={i.originalFilename} />
                <p className="mt-2 truncate font-semibold text-navy">{i.originalFilename}</p>
                <p className="truncate text-xs text-muted">{i.projectName}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <table className="mt-6 w-full text-sm">
          <thead className="text-left text-muted"><tr><th className="py-2">File</th><th>Project</th><th>Type</th><th>Source</th><th>Added (UTC)</th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-t border-border">
                <td className="py-2"><Link href={`/studio/library/${i.id}`} className="font-semibold text-brand">{i.originalFilename}</Link></td>
                <td>{i.projectName}</td>
                <td>{i.outputType === "video" ? "Video" : "Design"}</td>
                <td className="text-muted">{SOURCE[i.sourceType]}</td>
                <td>{i.createdAt.toISOString().slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
