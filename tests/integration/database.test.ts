import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { instantiateTemplate } from "@/features/studio/lib/templates";
import type { Database } from "@/types/database";
import { getTestEnv } from "../helpers/test-env";

type Client = SupabaseClient<Database>;
const env = getTestEnv();
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin: Client = createClient(env.url, env.secretKey, options);
const anon: Client = createClient(env.url, env.publishableKey, options);
const created: string[] = [];

async function newUser(name: string) {
  const email = `${name}-${crypto.randomUUID()}@example.test`;
  const password = crypto.randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  created.push(data.user.id);
  const client: Client = createClient(env.url, env.publishableKey, options);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}
async function ok<T>(query: PromiseLike<{ data: T; error: unknown }>): Promise<NonNullable<T>> {
  const { data, error } = await query;
  expect(error).toBeNull();
  return data as NonNullable<T>;
}

let alice: Awaited<ReturnType<typeof newUser>>;
let bob: Awaited<ReturnType<typeof newUser>>;
beforeAll(async () => {
  [alice, bob] = await Promise.all([newUser("Alice"), newUser("Bob")]);
});
afterAll(async () => {
  await Promise.all(created.map((id) => admin.auth.admin.deleteUser(id)));
});

const canvas = instantiateTemplate("dream-life")!;
const board = (client: Client) => ok(client.from("vision_boards").insert({ title: "Board", canvas }).select().single());
const goal = (client: Client, values = {}) => ok(client.from("goals").insert({ title: "Goal", ...values }).select().single());
const readGoal = (id: string) => ok(alice.client.from("goals").select().eq("id", id).single());
const PNG = new Blob([Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0))], { type: "image/png" });

describe("signup", () => {
  it("creates a profile and a free subscription", async () => {
    expect(await ok(alice.client.from("profiles").select("full_name, onboarded_at").single())).toEqual({ full_name: "Alice", onboarded_at: null });
    expect(await ok(alice.client.from("subscriptions").select("plan").single())).toEqual({ plan: "free" });
  });
  it("does not let users upgrade themselves", async () => {
    const { error } = await alice.client.from("subscriptions").update({ plan: "pro" }).eq("user_id", alice.id);
    expect(error?.code).toBe("42501");
  });
});

describe("private data isolation", () => {
  const rows = async (client: Client) => {
    const b = await board(client);
    const g = await goal(client, { vision_board_id: b.id });
    const h = await ok(client.from("habits").insert({ name: "Read" }).select().single());
    return [
      ["vision_boards", b.id],
      ["goals", g.id],
      ["habits", h.id],
      ["milestones", (await ok(client.from("milestones").insert({ goal_id: g.id, title: "M" }).select().single())).id],
      ["habit_logs", (await ok(client.from("habit_logs").insert({ habit_id: h.id, log_date: "2026-01-01" }).select().single())).id],
      ["tasks", (await ok(client.from("tasks").insert({ title: "T" }).select().single())).id],
      ["journal_entries", (await ok(client.from("journal_entries").insert({ content: "secret", entry_date: "2026-01-01" }).select().single())).id],
    ] as const;
  };
  it("hides every table from other users and from visitors", async () => {
    for (const [table, id] of await rows(alice.client)) {
      expect(await ok(bob.client.from(table).select("id").eq("id", id)), table).toEqual([]);
      expect(await ok(bob.client.from(table).delete().eq("id", id).select("id")), table).toEqual([]);
      expect(await ok(alice.client.from(table).select("id").eq("id", id)), table).toHaveLength(1);
      expect((await anon.from(table).select("id")).error?.code, table).toBe("42501");
    }
    expect(await ok(bob.client.from("profiles").select("id"))).toEqual([{ id: bob.id }]);
  });
  it("blocks updates by board id and writes as someone else", async () => {
    const b = await board(alice.client);
    expect(await ok(bob.client.from("vision_boards").update({ title: "hacked" }).eq("id", b.id).select())).toEqual([]);
    const forged = await bob.client.from("tasks").insert({ title: "x", user_id: alice.id });
    expect(forged.error?.code).toBe("42501");
    const mine = await ok(bob.client.from("tasks").insert({ title: "mine" }).select().single());
    expect((await bob.client.from("tasks").update({ user_id: alice.id }).eq("id", mine.id)).error?.code).toBe("42501");
  });
  it("blocks links to another user's records", async () => {
    const g = await goal(alice.client);
    const b = await board(alice.client);
    expect((await bob.client.from("milestones").insert({ goal_id: g.id, title: "x" })).error?.code).toBe("23503");
    expect((await bob.client.from("tasks").insert({ goal_id: g.id, title: "x" })).error?.code).toBe("23503");
    expect((await bob.client.from("goals").insert({ vision_board_id: b.id, title: "x" })).error?.code).toBe("23503");
  });
});

describe("boards", () => {
  it("round-trips the editable canvas and versions each change", async () => {
    const b = await board(alice.client);
    expect(b.canvas).toEqual(canvas);
    const next = { ...canvas, width: 1234 };
    const save = (version: number) => alice.client.from("vision_boards").update({ canvas: next }).eq("id", b.id).eq("version", version).select("version");
    expect(await ok(save(1))).toEqual([{ version: 2 }]);
    expect(await ok(save(1))).toEqual([]);
    const renamed = await ok(alice.client.from("vision_boards").update({ title: "New", version: 99 }).eq("id", b.id).select().single());
    expect(renamed.version).toBe(2);
  });
  it("keeps goals when their board is deleted", async () => {
    const b = await board(alice.client);
    const g = await goal(alice.client, { vision_board_id: b.id });
    await ok(alice.client.from("vision_boards").delete().eq("id", b.id).select());
    expect((await readGoal(g.id)).vision_board_id).toBeNull();
  });
});

describe("goals and milestones", () => {
  it("derives progress and status as milestones change", async () => {
    const g = await goal(alice.client);
    const ms = await ok(alice.client.from("milestones").insert([{ goal_id: g.id, title: "1" }, { goal_id: g.id, title: "2" }]).select());
    const toggle = (i: number, is_completed: boolean) => ok(alice.client.from("milestones").update({ is_completed }).eq("id", ms[i].id).select().single());
    expect((await toggle(0, true)).completed_at).not.toBeNull();
    expect(await readGoal(g.id)).toMatchObject({ progress: 50, status: "in_progress", completed_at: null });
    await toggle(1, true);
    const complete = await readGoal(g.id);
    expect(complete).toMatchObject({ progress: 100, status: "completed" });
    expect(complete.completed_at).not.toBeNull();
    expect((await toggle(1, false)).completed_at).toBeNull();
    expect(await readGoal(g.id)).toMatchObject({ progress: 50, status: "in_progress", completed_at: null });
    await ok(alice.client.from("milestones").delete().eq("id", ms[1].id).select());
    expect(await readGoal(g.id)).toMatchObject({ progress: 100, status: "completed" });
  });
  it("respects manual progress until automatic is switched back on", async () => {
    const g = await goal(alice.client);
    await ok(alice.client.from("milestones").insert({ goal_id: g.id, title: "1" }).select());
    const set = (values: object) => ok(alice.client.from("goals").update(values).eq("id", g.id).select().single());
    expect(await set({ progress: 40, auto_progress: false })).toMatchObject({ progress: 40, status: "in_progress" });
    expect(await set({ auto_progress: true })).toMatchObject({ progress: 0 });
  });
  it("completes and reopens by status", async () => {
    const g = await goal(alice.client);
    const set = (status: "completed" | "paused") => ok(alice.client.from("goals").update({ status }).eq("id", g.id).select().single());
    expect(await set("completed")).toMatchObject({ progress: 100 });
    expect(await set("paused")).toMatchObject({ completed_at: null, status: "paused" });
  });
});

describe("habits", () => {
  it("prevents two completions on one date", async () => {
    const h = await ok(alice.client.from("habits").insert({ name: "Run" }).select().single());
    const log = { habit_id: h.id, log_date: "2026-02-02" };
    await ok(alice.client.from("habit_logs").insert(log).select());
    expect((await alice.client.from("habit_logs").insert(log)).error?.code).toBe("23505");
    await alice.client.from("habit_logs").upsert(log, { onConflict: "habit_id,log_date", ignoreDuplicates: true });
    expect(await ok(alice.client.from("habit_logs").select("id").eq("habit_id", h.id))).toHaveLength(1);
  });
  it("rejects an empty or invalid schedule", async () => {
    for (const schedule of [[], [9]]) {
      expect((await alice.client.from("habits").insert({ name: "x", schedule })).error?.code).toBe("23514");
    }
  });
});

describe("storage", () => {
  it("only lets owners upload to, read and delete their files", async () => {
    const b = await board(alice.client);
    const path = `${alice.id}/${b.id}/photo.png`;
    const assets = (c: Client) => c.storage.from("board-assets");
    expect((await assets(bob.client).upload(path, PNG)).error).not.toBeNull();
    expect((await assets(bob.client).upload(`${bob.id}/${b.id}/x.png`, PNG)).error).not.toBeNull();
    expect((await assets(anon).upload(path, PNG)).error).not.toBeNull();
    expect((await assets(alice.client).upload(path, PNG)).error).toBeNull();
    expect((await assets(bob.client).createSignedUrl(path, 60)).error).not.toBeNull();
    expect((await assets(bob.client).download(path)).error).not.toBeNull();
    await assets(bob.client).remove([path]);
    expect((await assets(alice.client).createSignedUrl(path, 60)).error).toBeNull();
    expect((await assets(alice.client).upload(`${alice.id}/${b.id}/x.svg`, new Blob(["<svg/>"], { type: "image/svg+xml" }))).error).not.toBeNull();
    expect((await assets(alice.client).copy(path, `${bob.id}/${b.id}/stolen.png`)).error).not.toBeNull();
    expect((await assets(alice.client).remove([path])).data).toHaveLength(1);
  });
});

describe("account deletion", () => {
  it("removes the user and everything they own, and nobody else", async () => {
    const temp = await newUser("Temp");
    await board(temp.client);
    expect((await anon.rpc("delete_own_account")).error).not.toBeNull();
    expect((await temp.client.rpc("delete_own_account")).error).toBeNull();
    expect((await admin.auth.admin.getUserById(temp.id)).data.user).toBeNull();
    expect(await ok(admin.from("vision_boards").select("id").eq("user_id", temp.id))).toEqual([]);
    expect((await admin.auth.admin.getUserById(alice.id)).data.user?.id).toBe(alice.id);
  });
});
