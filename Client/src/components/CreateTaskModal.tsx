import { useMemo, useState } from "react";
import { api } from "../api/api";
import type { User } from "../types/user";
import { getErrorMessage } from "../utils/error";

export default function CreateTaskModal(props: {
  open: boolean;
  onClose: () => void;
  users: User[];
  onCreated: () => void;
}) {
  const { open, onClose, users, onCreated } = props;

  const employees = useMemo(
    () => users.filter((u) => u.role === "employee"),
    [users]
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const reset = () => {
    setTitle("");
    setDescription("");
    setAssignedTo("");
    setErr(null);
    setLoading(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = async () => {
    setErr(null);

    if (!title.trim()) {
      setErr("Title is required.");
      return;
    }
    if (!assignedTo) {
      setErr("Please assign this task to an employee (compulsory).");
      return;
    }

    try {
      setLoading(true);
      await api.post("/tasks/new-task", {
        title: title.trim(),
        description: description.trim() || null,
        assigned_to: assignedTo,
      });

      // ✅ Don't push into tasks here; socket will broadcast.
      onCreated();
      reset();
    } catch (e: unknown) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={close}
      />

      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold text-slate-900">
              Create task
            </div>
            <div className="mt-1 text-sm text-slate-600">
              Assignee is compulsory for creation.
            </div>
          </div>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
            onClick={close}
            type="button"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Title
            </label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title…"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Description
            </label>
            <textarea
              className="input min-h-[96px] resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description…"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Assign to (required)
            </label>
            <select
              className="select"
              value={assignedTo}
              onChange={(e) =>
                setAssignedTo(e.target.value ? Number(e.target.value) : "")
              }
            >
              <option value="">Select employee…</option>
              {employees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username} (#{u.id})
                </option>
              ))}
            </select>
          </div>

          {err && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {err}
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button className="btn-outline" onClick={close} type="button">
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={loading || !title.trim() || !assignedTo}
            type="button"
          >
            {loading ? "Creating…" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
