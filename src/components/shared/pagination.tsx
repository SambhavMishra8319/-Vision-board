import Link from "next/link";
import { Button } from "@/components/ui/button";
import { buildQuery, type SearchParams } from "@/lib/search-params";

export function Pagination({
  page,
  pageCount,
  params,
}: {
  page: number;
  pageCount: number;
  params: SearchParams;
}) {
  if (pageCount <= 1) return null;
  const link = (target: number, label: string, disabled: boolean) =>
    disabled ? (
      <Button variant="outline" size="sm" disabled>
        {label}
      </Button>
    ) : (
      <Button variant="outline" size="sm" asChild>
        <Link href={buildQuery(params, { page: String(target) })}>{label}</Link>
      </Button>
    );
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
      {link(page - 1, "Previous", page <= 1)}
      <span className="text-muted-foreground text-sm tabular-nums">
        Page {page} of {pageCount}
      </span>
      {link(page + 1, "Next", page >= pageCount)}
    </nav>
  );
}
