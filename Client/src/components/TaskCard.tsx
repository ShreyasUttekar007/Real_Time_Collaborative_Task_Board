import { useMemo, useState } from "react";
import type { Task, TaskStatus } from "../types/task";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("");
}

function statusPill(status: TaskStatus) {
  const base =
    "inline-flex items-center rounded-full px-2 py-1 text-[11px] font-semibold";
  if (status === "todo") return `${base} bg-amber-100 text-amber-800`;
  if (status === "in_progress") return `${base} bg-blue-100 text-blue-800`;
  return `${base} bg-emerald-100 text-emerald-800`;
}

type TaskWithAssigneeName = Task & {
  assigned_username?: string | null;
  assignedToUsername?: string | null;
  assigned_to_username?: string | null;
};

function prevStatus(s: TaskStatus): TaskStatus | null {
  if (s === "done") return "in_progress";
  if (s === "in_progress") return "todo";
  return null;
}

function nextStatus(s: TaskStatus): TaskStatus | null {
  if (s === "todo") return "in_progress";
  if (s === "in_progress") return "done";
  return null;
}

function label(s: TaskStatus) {
  if (s === "todo") return "Todo";
  if (s === "in_progress") return "In Progress";
  return "Done";
}

export default function TaskCard(props: {
  task: Task;
  isManager: boolean;
  canEmployeeUpdate: boolean;
  onEmployeeStatusChange?: (id: number, status: TaskStatus) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
}) {
  const {
    task,
    isManager,
    canEmployeeUpdate,
    onEmployeeStatusChange,
    onEdit,
    onDelete,
  } = props;

  const [menuOpen, setMenuOpen] = useState(false);

  const assigneeLabel = useMemo(() => {
    const t = task as TaskWithAssigneeName;
    return (
      t.assigned_username ??
      t.assignedToUsername ??
      t.assigned_to_username ??
      (t.assigned_to ? `User #${task.assigned_to}` : null)
    );
  }, [task]);

  const canShowMenu = isManager && (onEdit || onDelete);
  const canMove = canEmployeeUpdate && !!onEmployeeStatusChange;

  const prev = prevStatus(task.status);
  const next = nextStatus(task.status);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="truncate text-sm font-semibold text-slate-900">
              {task.title}
            </div>
            <span className={statusPill(task.status)}>
              {label(task.status)}
            </span>
          </div>

          {task.description ? (
            <div className="mt-1 line-clamp-2 text-sm text-slate-600">
              {task.description}
            </div>
          ) : (
            <div className="mt-1 text-sm text-slate-400 italic">
              No description
            </div>
          )}
        </div>

        {/* Manager menu */}
        {canShowMenu && (
          <div className="relative">
            <button
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
              onClick={() => setMenuOpen((v) => !v)}
              type="button"
            >
              ⋯
            </button>

            {menuOpen && (
              <div
                className="absolute right-0 z-20 mt-2 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                onMouseLeave={() => setMenuOpen(false)}
              >
                {onEdit && (
                  <button
                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(task);
                    }}
                    type="button"
                  >
                    Edit
                  </button>
                )}
                {onDelete && (
                  <button
                    className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(task);
                    }}
                    type="button"
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between gap-3">
        {/* Assignee */}
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {assigneeLabel ? initials(assigneeLabel) : "—"}
          </div>
          <div className="truncate">
            <div className="text-xs text-slate-500">Assignee</div>
            <div className="text-sm font-medium text-slate-800">
              {assigneeLabel ?? "—"}
            </div>
          </div>
        </div>

        {/* Employee status movement (text-based, explicit) */}
        {canMove && (
          <div className="flex flex-col items-end gap-1">
            {prev && (
              <button
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
                onClick={() =>
                  onEmployeeStatusChange?.(task.id, prev)
                }
                type="button"
              >
                {label(task.status)} → {label(prev)}
              </button>
            )}

            {next && (
              <button
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
                onClick={() =>
                  onEmployeeStatusChange?.(task.id, next)
                }
                type="button"
              >
                {label(task.status)} → {label(next)}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
