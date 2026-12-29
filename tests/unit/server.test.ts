import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const { getUser, createClient } = vi.hoisted(() => ({ getUser: vi.fn(), createClient: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getUser }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

import { PUT } from "@/app/api/boards/[id]/route";
import { GET as exportData } from "@/app/api/export/route";
import { GET as journal } from "@/app/api/journal/route";
import { createTask } from "@/features/tasks/actions";
import { setHabitLog } from "@/features/habits/actions";
import { instantiateTemplate } from "@/features/studio/lib/templates";
import { getAiProvider } from "@/lib/ai/provider";

const ID = "7b8e1f0a-55c1-4a39-9a3d-0c3c6d9c2f11";
type Result = { data: unknown; error: { code: string; message: string } | null };

/** Chainable stand-in for a Supabase query: each from() resolves to the next result. */
function mockDb(...results: Result[]) {
  const calls: [string, ...unknown[]][] = [];
  createClient.mockResolvedValue({
    from(table: string) {
      calls.push(["from", table]);
      const result = results.shift() ?? { data: null, error: null };
      const chain: unknown = new Proxy({}, {
        get: (_, method: string) =>
          method === "then"
            ? (resolve: (r: Result) => void) => resolve(result)
            : (...args: unknown[]) => (calls.push([method, ...args]), chain),
      });
      return chain;
    },
  });
  return calls;
}

beforeEach(() => {
  getUser.mockReset().mockResolvedValue({ id: "user-1" });
  createClient.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("server actions", () => {
  const task = { title: "Call", description: "", due_date: null, priority: "low", goal_id: null };
  it("refuse signed-out callers before touching the database", async () => {
    getUser.mockResolvedValue(null);
    expect(await createTask(task)).toMatchObject({ ok: false });
    expect(createClient).not.toHaveBeenCalled();
  });
  it("reject invalid input before touching the database", async () => {
    expect(await createTask({ ...task, title: "" })).toEqual({ ok: false, error: "What needs doing?" });
    expect(createClient).not.toHaveBeenCalled();
  });
  it("never forward a client-supplied user id", async () => {
    const calls = mockDb({ data: { id: ID }, error: null });
    expect(await createTask({ ...task, user_id: "victim" })).toEqual({ ok: true, data: { id: ID } });
    expect(calls.find(([m]) => m === "insert")?.[1]).toEqual(task);
  });
  it("hide database details from the user", async () => {
    mockDb({ data: null, error: { code: "XX000", message: "secret internals" } });
    const result = await createTask(task);
    expect(JSON.stringify(result)).not.toContain("secret");
  });
  it("block habit check-ins for the future", async () => {
    mockDb({ data: { timezone: "UTC" }, error: null });
    expect(await setHabitLog({ habitId: ID, date: "2999-01-01", done: true })).toMatchObject({ ok: false, error: expect.stringContaining("future") });
  });
});

describe("PUT /api/boards/[id]", () => {
  const canvas = instantiateTemplate("blank");
  const put = (body: unknown, headers: Record<string, string> = {}, id = ID) =>
    PUT(
      new NextRequest(`http://app.test/api/boards/${id}`, {
        method: "PUT",
        body: typeof body === "string" ? body : JSON.stringify(body),
        headers: { host: "app.test", ...headers },
      }),
      { params: Promise.resolve({ id }) },
    );
  it("requires a session and the same origin", async () => {
    expect((await put({ version: 1, canvas }, { origin: "https://evil.test" })).status).toBe(403);
    getUser.mockResolvedValue(null);
    expect((await put({ version: 1, canvas })).status).toBe(401);
  });
  it("validates the document", async () => {
    expect((await put("not json")).status).toBe(400);
    expect((await put({ version: 1, canvas: { elements: "x" } })).status).toBe(422);
    expect((await put({ version: 1, canvas }, {}, "123")).status).toBe(404);
  });
  it("saves only on top of the version the client has", async () => {
    const calls = mockDb({ data: { version: 5 }, error: null });
    const response = await put({ version: 4, canvas });
    expect(await response.json()).toEqual({ version: 5 });
    expect(calls).toContainEqual(["eq", "version", 4]);
  });
  it("tells a conflict apart from a missing board", async () => {
    mockDb({ data: null, error: null }, { data: { version: 9 }, error: null });
    const conflict = await put({ version: 4, canvas });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ version: 9 });
    mockDb({ data: null, error: null }, { data: null, error: null });
    expect((await put({ version: 4, canvas })).status).toBe(404);
  });
});

describe("private endpoints", () => {
  it("reject signed-out requests", async () => {
    getUser.mockResolvedValue(null);
    expect((await exportData()).status).toBe(401);
    expect((await journal(new NextRequest("http://app.test/api/journal"))).status).toBe(401);
  });
});

describe("AI provider", () => {
  const env = (values: Record<string, string>) => values as unknown as NodeJS.ProcessEnv;
  const request = { system: "s", prompt: "p", schema: z.object({ steps: z.array(z.string()) }) };
  const reply = (body: unknown, status = 200) => vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body), { status }));

  it("is off unless fully configured", () => {
    expect(getAiProvider(env({}))).toBeNull();
    expect(getAiProvider(env({ AI_PROVIDER: "anthropic", AI_MODEL: "m" }))).toBeNull();
    expect(getAiProvider(env({ AI_PROVIDER: "openai-compatible", AI_MODEL: "m" }))).toBeNull();
  });
  it("parses a valid structured reply from each provider", async () => {
    const text = JSON.stringify({ steps: ["a"] });
    reply({ choices: [{ message: { content: text } }] });
    const local = getAiProvider(env({ AI_PROVIDER: "openai-compatible", AI_MODEL: "m", AI_BASE_URL: "http://x/v1/" }))!;
    expect(await local.generate(request)).toEqual({ steps: ["a"] });
    const fetchMock = reply({ stop_reason: "end_turn", content: [{ type: "text", text }] });
    const claude = getAiProvider(env({ AI_PROVIDER: "anthropic", AI_MODEL: "m", AI_API_KEY: "k" }))!;
    expect(await claude.generate(request)).toEqual({ steps: ["a"] });
    const body = JSON.parse(String(fetchMock.mock.lastCall![1]!.body));
    expect(body.output_config.format).toMatchObject({ type: "json_schema", schema: { additionalProperties: false } });
  });
  it("turns bad replies into errors instead of inventing content", async () => {
    const claude = getAiProvider(env({ AI_PROVIDER: "anthropic", AI_MODEL: "m", AI_API_KEY: "k" }))!;
    reply({ stop_reason: "end_turn", content: [{ type: "text", text: '{"steps":1}' }] });
    await expect(claude.generate(request)).rejects.toThrow("couldn't read");
    reply({ stop_reason: "max_tokens", content: [] });
    await expect(claude.generate(request)).rejects.toThrow("couldn't finish");
    reply({}, 401);
    await expect(claude.generate(request)).rejects.toThrow("credentials");
  });
});
