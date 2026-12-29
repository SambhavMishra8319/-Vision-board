// Creates a demo account with sample data in the LOCAL Supabase stack.
// Usage: npm run db:start && npm run db:seed
// Re-running replaces the previous demo account. It refuses non-local databases.
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { runnerImport } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url)).replaceAll("\\", "/");
const load = async (path) =>
  (await runnerImport(`${root}${path}`, { configFile: false, root, resolve: { alias: { "@": `${root}src` } } })).module;
const { getTestEnv } = await load("tests/helpers/test-env.ts");
const { instantiateTemplate } = await load("src/features/studio/lib/templates.ts");

const env = getTestEnv();
if (!["127.0.0.1", "localhost"].includes(new URL(env.url).hostname)) throw new Error("The demo seed only runs on a local database.");
const db = createClient(env.url, env.secretKey, { auth: { persistSession: false } });
const must = async (query) => {
  const { data, error } = await query;
  if (error) throw error;
  return data;
};
const add = (table, rows) => must(db.from(table).insert(rows.map((r) => ({ user_id, ...r })), { defaultToNull: false }).select());
const time = (n) => new Date(Date.now() + n * 864e5).toISOString();
const day = (n) => time(n).slice(0, 10);

const email = "demo@example.test";
const { users } = await must(db.auth.admin.listUsers({ perPage: 1000 }));
const old = users.find((u) => u.email === email);
if (old) await must(db.auth.admin.deleteUser(old.id));
const password = `demo-${crypto.randomUUID().slice(0, 13)}`;
const { user } = await must(db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Asha Rao" } }));
const user_id = user.id;
await must(db.from("profiles").update({ onboarded_at: time(0), theme: "light", life_categories: ["home", "business"] }).eq("id", user_id));

const boards = await add("vision_boards", [
  { title: "The life I'm creating", category: "lifestyle", canvas: instantiateTemplate("dream-life") },
  { title: "Somewhere new", category: "travel", canvas: instantiateTemplate("travel-dreams") },
  { title: "The studio", category: "business", canvas: instantiateTemplate("business-vision") },
  { title: "A calmer home", category: "home", canvas: instantiateTemplate("dream-home") },
]);
const goals = await add("goals", [
  { title: "Move to the coast", description: "A place where mornings start with a walk by the water.", category: "home", priority: "high", target_date: day(90), vision_board_id: boards[0].id },
  { title: "Launch the studio", category: "business", progress: 45, target_date: day(5), vision_board_id: boards[2].id },
  { title: "Learn Portuguese", category: "travel", progress: 20, vision_board_id: boards[1].id },
  { title: "Read 20 books", category: "growth", status: "completed" },
]);
await add("milestones", ["Choose three neighbourhoods", "Save the deposit", "Spend a trial month there", "Find a flat"].map((title, i) => ({ title, goal_id: goals[0].id, is_completed: i < 2, due_date: day(i * 20) })));
const habits = await add("habits", [
  { name: "Morning pages", color: "clay", start_date: day(-40) },
  { name: "Run", color: "sage", schedule: [1, 3, 5], start_date: day(-40) },
]);
const past = Array.from({ length: 38 }, (_, i) => -i - 1);
await add("habit_logs", [
  ...past.filter((n) => n % 7 !== -5).map((n) => ({ habit_id: habits[0].id, log_date: day(n) })),
  ...past.filter((n) => [1, 3, 5].includes(new Date(day(n)).getUTCDay()) && n % 4 !== 0).map((n) => ({ habit_id: habits[1].id, log_date: day(n) })),
]);
await add("tasks", [
  { title: "Email the letting agent", due_date: day(0), goal_id: goals[0].id },
  { title: "Sketch the logo", due_date: day(-1), priority: "high", goal_id: goals[1].id },
  ...["Compare rents", "Book a language tutor", "Draft the price list", "Call the bank", "Order sample prints", "Visit the harbour", "Write the welcome email", "Clear the spare room", "Practise introductions", "Register the domain"].map((title, i) => ({ title, completed_at: time(-(i * i) % 45) })),
]);
await add("journal_entries", [
  { title: "A slow day", content: "Walked the long way home. It helped more than the plan did.", mood: "good", entry_date: day(0) },
  { title: "Harbour", content: "Stood by the water for an hour. This is the right direction.", mood: "great", entry_date: day(-3) },
]);
console.log(`Demo account ready.\n  Email:    ${email}\n  Password: ${password}`);
