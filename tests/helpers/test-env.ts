import { execSync } from "node:child_process";

export type TestEnv = { url: string; publishableKey: string; secretKey: string; mailUrl: string | null };

/**
 * Finds the Supabase project used for tests: TEST_SUPABASE_* variables, or the
 * local stack started with `npm run db:start`. These tests create and delete
 * accounts, so anything that isn't on this machine must be allowed explicitly.
 */
export function getTestEnv(): TestEnv {
  const { TEST_SUPABASE_URL, TEST_SUPABASE_PUBLISHABLE_KEY, TEST_SUPABASE_SECRET_KEY } = process.env;
  let env: TestEnv;
  if (TEST_SUPABASE_URL && TEST_SUPABASE_PUBLISHABLE_KEY && TEST_SUPABASE_SECRET_KEY) {
    env = {
      url: TEST_SUPABASE_URL,
      publishableKey: TEST_SUPABASE_PUBLISHABLE_KEY,
      secretKey: TEST_SUPABASE_SECRET_KEY,
      mailUrl: process.env.TEST_MAILPIT_URL ?? null,
    };
  } else {
    let status: Record<string, string>;
    try {
      const output = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      status = JSON.parse(output.slice(output.indexOf("{"), output.lastIndexOf("}") + 1));
    } catch {
      throw new Error("No test database. Run `npm run db:start`, or set the TEST_SUPABASE_* variables.");
    }
    env = {
      url: status.API_URL,
      publishableKey: status.PUBLISHABLE_KEY,
      secretKey: status.SECRET_KEY,
      mailUrl: status.MAILPIT_URL ?? null,
    };
  }
  const local = ["127.0.0.1", "localhost"].includes(new URL(env.url).hostname);
  if (!local && process.env.TEST_SUPABASE_ALLOW_REMOTE !== "yes") {
    throw new Error("Refusing to run destructive tests on a remote project. Set TEST_SUPABASE_ALLOW_REMOTE=yes for a dedicated test project.");
  }
  return env;
}
