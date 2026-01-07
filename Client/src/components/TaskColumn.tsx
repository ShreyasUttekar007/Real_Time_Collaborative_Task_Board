import type { Task, TaskStatus } from "../types/task";
import TaskCard from "./TaskCard";

const META: Record<
  TaskStatus,
  { title: string; subtitle: string }
> = {
  todo: { title: "Todo", subtitle: "Not started yet" },
  in_progress: { title: "In progress", subtitle: "Work ongoing" },
  done: { title: "Done", subtitle: "Completed" },
};

export default function TaskColumn(props: {
  status: TaskStatus;
  tasks: Task[];
  isManager: boolean;
  canEmployeeUpdate: boolean;
  onEmployeeStatusChange?: (id: number, status: TaskStatus) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
}) {
  const { status, tasks, isManager, canEmployeeUpdate, onEmployeeStatusChange, onEdit, onDelete } = props;
  const meta = META[status];

  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-sm">
      <header className="mb-3 flex items-start justify-between">
        <div>
          <div className="text-sm font-semibold text-slate-900">
            {meta.title}
          </div>
          <div className="text-xs text-slate-600">{meta.subtitle}</div>
        </div>

        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-2 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200">
          {tasks.length}
        </span>
      </header>

      <div className="flex flex-col gap-3">
        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No tasks here.
          </div>
        ) : (
          tasks.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              isManager={isManager}
              canEmployeeUpdate={canEmployeeUpdate}
              onEmployeeStatusChange={onEmployeeStatusChange}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </section>
  );
}
