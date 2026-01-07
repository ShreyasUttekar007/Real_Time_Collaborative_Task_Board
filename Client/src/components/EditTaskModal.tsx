import { useEffect, useMemo, useState } from "react";
import { api } from "../api/api";
import { getErrorMessage } from "../utils/error";
import type { Task, TaskStatus } from "../types/task";
import type { User } from "../types/user";

export default function EditTaskModal({
  open,
  task,
  users,
  onClose,
  onSaved,
}: {
  open: boolean;
  task: Task | null;
  users: User[];
  onClose: () => void;
  onSaved: (task: Task) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [assignedTo, setAssignedTo] = useState<number | "">("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const employees = useMemo(
    () => users.filter((u) => u.role === "employee"),
    [users]
  );

  useEffect(() => {
    if (!task) return;
    setTitle(task.title ?? "");
    setDescription(task.description ?? "");
    setStatus(task.status);
    setAssignedTo(task.assigned_to ?? "");
    setError(null);
  }, [task]);

  if (!open || !task) return null;

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await api.put(`/tasks/${task.id}`, {
        title: title || undefined,
        description: description || undefined,
        status,
        assigned_to: assignedTo === "" ? undefined : assignedTo,
      });
      onSaved(res.data.task);
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="card w-full max-w-xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-base font-bold text-slate-900">Edit task</div>
            <div className="text-sm text-slate-600">
              Update details, status, or assignee.
            </div>
          </div>
          <button className="btn-outline" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Title
            </label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Description
            </label>
            <input
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Status
            </label>
            <select
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              <option value="todo">todo</option>
              <option value="in_progress">in_progress</option>
              <option value="done">done</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Assign to
            </label>
            <select
              className="select"
              value={assignedTo}
              onChange={(e) =>
                setAssignedTo(e.target.value ? Number(e.target.value) : "")
              }
            >
              <option value="">Unassigned</option>
              {employees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username} (#{u.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn-primary" onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
