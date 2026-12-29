import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ login: vi.fn(), signup: vi.fn(), completeTask: vi.fn(), createHabit: vi.fn() }));
vi.mock("@/features/auth/actions", () => ({ login: mocks.login, signup: mocks.signup, requestPasswordReset: vi.fn(), setNewPassword: vi.fn() }));
vi.mock("@/features/tasks/actions", () => ({ completeTask: mocks.completeTask, deleteTask: vi.fn(), createTask: vi.fn(), updateTask: vi.fn() }));
vi.mock("@/features/habits/actions", () => ({ createHabit: mocks.createHabit, updateHabit: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { GoogleButton, LoginForm, SignupForm } from "@/features/auth/components";
import { HabitDialog } from "@/features/habits/habit-dialog";
import { TaskList } from "@/features/tasks/task-list";
import type { TaskWithGoal } from "@/types";

const user = userEvent.setup();
beforeEach(() => Object.values(mocks).forEach((m) => m.mockReset().mockResolvedValue({ ok: true, data: undefined })));

describe("auth forms", () => {
  it("shows login errors next to the fields and does not submit", async () => {
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "nope");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    expect(mocks.login).not.toHaveBeenCalled();
  });
  it("submits a valid signup and asks to confirm by email", async () => {
    render(<SignupForm />);
    await user.type(screen.getByLabelText("Name"), "Asha");
    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "longenough");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Check your email")).toBeInTheDocument();
    expect(mocks.signup).toHaveBeenCalledWith({ fullName: "Asha", email: "asha@example.com", password: "longenough" });
  });
  it("explains when Google is not configured", () => {
    render(<GoogleButton enabled={false} />);
    expect(screen.getByRole("button", { name: /google/i })).toBeDisabled();
    expect(screen.getByText(/isn't configured/)).toBeInTheDocument();
  });
});

describe("shared behaviour", () => {
  it("requires typing the word before a destructive action", async () => {
    const onConfirm = vi.fn().mockResolvedValue(true);
    render(<ConfirmDialog trigger={<button>Open</button>} title="Sure?" description="Gone forever" typeToConfirm="DELETE" onConfirm={onConfirm} />);
    await user.click(screen.getByText("Open"));
    const confirm = screen.getByRole("button", { name: "Delete" });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText(/Type DELETE/), "DELETE");
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledOnce();
  });
  it("completes a task", async () => {
    const task = { id: "t1", title: "Call the bank", description: "", due_date: "2026-01-01", priority: "high", completed_at: null, goal_id: null, goals: null } as TaskWithGoal;
    render(<TaskList tasks={[task]} goals={[]} today="2026-01-05" />);
    expect(screen.getByText(/Overdue/)).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Call the bank" }));
    await waitFor(() => expect(mocks.completeTask).toHaveBeenCalledWith({ id: "t1", done: true }));
  });
  it("creates a habit on chosen days", async () => {
    render(<HabitDialog trigger={<button>New</button>} />);
    await user.click(screen.getByText("New"));
    await user.click(screen.getByRole("button", { name: "Reading" }));
    await user.click(screen.getByRole("button", { name: "Sun" }));
    await user.click(screen.getByRole("button", { name: "Add habit" }));
    await waitFor(() => expect(mocks.createHabit).toHaveBeenCalledWith(expect.objectContaining({ name: "Reading", schedule: [1, 2, 3, 4, 5, 6] })));
  });
});
