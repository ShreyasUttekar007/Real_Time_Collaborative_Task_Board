import { api } from "../api/api";
import { getErrorMessage } from "../utils/error";
import { useState } from "react";
import type { Task } from "../types/task";

export default function DeleteConfirmModal({
  open,
  task,
  onClose,
  onDeleted,
}: {
  open: boolean;
  task: Task | null;
  onClose: () => void;
  onDeleted: (taskId: number) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (!open || !task) return null;

  const del = async () => {
    setError(null);
    setDeleting(true);
    try {
      await api.delete(`/tasks/${task.id}`);
      onDeleted(task.id);
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="card w-full max-w-lg p-5">
        <div className="text-base font-bold text-slate-900">Delete task?</div>
        <div className="mt-1 text-sm text-slate-600">
          This will permanently delete{" "}
          <span className="font-semibold text-slate-900">{task.title}</span>.
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={onClose} disabled={deleting}>
            Cancel
          </button>
          <button className="btn-danger" onClick={del} disabled={deleting}>
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
