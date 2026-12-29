import { LayoutDashboard, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchFilter, SelectFilter } from "@/components/shared/filters";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { BoardCard } from "@/features/boards/board-card";
import { CreateBoardDialog } from "@/features/boards/create-board-dialog";
import { listBoards } from "@/features/boards/queries";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, CATEGORY_IDS } from "@/lib/constants";
import { enumParam, pageParam, param } from "@/lib/search-params";

export const metadata: Metadata = { title: "Vision boards" };

export default async function BoardsPage({ searchParams }: PageProps<"/boards">) {
  const { supabase } = await requireUser();
  const params = await searchParams;
  const q = param(params, "q");
  const category = enumParam(params, "category", CATEGORY_IDS);
  const page = pageParam(params);
  const { boards, urls, pageCount } = await listBoards(supabase, { q, category, page, sort: param(params, "sort") });
  const filtered = Boolean(q || category || page > 1);
  const newBoard = (
    <CreateBoardDialog
      trigger={
        <Button>
          <Plus /> New board
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader title="Vision boards" description="The pictures behind your plans.">
        {newBoard}
      </PageHeader>
      <div className="mb-8 flex flex-wrap gap-3">
        <SearchFilter placeholder="Search boards" />
        <SelectFilter
          name="category"
          label="Category"
          allLabel="All categories"
          options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
        />
        <SelectFilter
          name="sort"
          label="Sort by"
          options={[
            { value: "updated", label: "Last edited" },
            { value: "created", label: "Newest" },
            { value: "title", label: "Name" },
          ]}
        />
      </div>
      {boards.length > 0 ? (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {boards.map((board) => (
            <BoardCard key={board.id} board={board} urls={urls} />
          ))}
        </div>
      ) : filtered ? (
        <EmptyState icon={LayoutDashboard} title="No boards match" description="Try a different search or category.">
          <Button asChild variant="outline">
            <Link href="/boards">Clear filters</Link>
          </Button>
        </EmptyState>
      ) : (
        <EmptyState
          icon={LayoutDashboard}
          title="Make your first board"
          description="Start with a template and replace the pictures with your own."
        >
          {newBoard}
        </EmptyState>
      )}
      <Pagination page={page} pageCount={pageCount} params={params} />
    </>
  );
}
