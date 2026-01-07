import { useEffect, useMemo, useState } from "react";
import { api } from "../api/api";
import { connectSocket, disconnectSocket } from "../socket/socket";
import { clearAuth, getRole } from "../auth/auth";
import ActiveUsers from "../components/ActiveUsers";
import TaskColumn from "../components/TaskColumn";
import EditTaskModal from "../components/EditTaskModal";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import { getErrorMessage } from "../utils/error";
import type { Task, TaskStatus } from "../types/task";
import type { User } from "../types/user";
import CreateTaskModal from "../components/CreateTaskModal";
import toast from "react-hot-toast";

type ActiveUsersPayload = {
  count: number;
  users: Array<{ userId: number; role: string }>;
};

function upsertTask(prev: Task[], task: Task) {
  const idx = prev.findIndex((t) => t.id === task.id);
  if (idx === -1) return [task, ...prev];
  const copy = prev.slice();
  copy[idx] = task;
  return copy;
}

export default function Board({
  onLogout,
  onOpenUsers,
}: {
  onLogout: () => void;
  onOpenUsers: () => void;
}) {
  const [role, setRole] = useState<"manager" | "employee" | null>(null);
  const isManager = role === "manager";
  const isEmployee = role === "employee";

  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [active, setActive] = useState<ActiveUsersPayload>({
    count: 0,
    users: [],
  });

  // UI state
  const [q, setQ] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState<number | "all">("all");

  // Modals
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Optional: small loading state (keeps UI stable)
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    (async () => {
      setLoading(true);
      try {
        const r = await getRole();
        if (!mounted) return;
        setRole(r);

        const t = await api.get("/tasks");
        if (!mounted) return;
        setTasks(t.data.tasks || []);

        if (r === "manager") {
          const u = await api.get("/users");
          if (!mounted) return;
          setUsers(u.data.users || []);
        }

        const socket = await connectSocket();

        socket.on("active_users_update", (payload: ActiveUsersPayload) =>
          setActive(payload)
        );

        // ✅ Deduped add (fixes "created twice" issue)
        socket.on("task_created", (task: Task) =>
          setTasks((prev) =>
            prev.some((x) => x.id === task.id) ? prev : [task, ...prev]
          )
        );

        socket.on("task_updated", (task: Task) =>
          setTasks((prev) => upsertTask(prev, task))
        );

        socket.on("task_deleted", ({ id }: { id: number }) =>
          setTasks((prev) => prev.filter((t) => t.id !== id))
        );
      } catch (e: unknown) {
        toast.error(getErrorMessage(e));
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
      disconnectSocket();
    };
  }, []);

  const logout = async () => {
    await clearAuth();
    onLogout();
  };

  const filteredTasks = useMemo(() => {
    const query = q.trim().toLowerCase();

    return tasks.filter((t) => {
      const matchesQuery =
        !query ||
        t.title.toLowerCase().includes(query) ||
        (t.description ?? "").toLowerCase().includes(query);

      const matchesAssignee =
        assigneeFilter === "all" || (t.assigned_to ?? null) === assigneeFilter;

      return matchesQuery && matchesAssignee;
    });
  }, [tasks, q, assigneeFilter]);

  const grouped = useMemo(() => {
    const by: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      done: [],
    };
    for (const t of filteredTasks) by[t.status].push(t);
    return by;
  }, [filteredTasks]);

  const employeeUpdateStatus = async (id: number, status: TaskStatus) => {
    try {
      await api.put(`/tasks/${id}`, { status });
      toast.success(`Moved to ${status}`);
      // socket will update
    } catch (e: unknown) {
      toast.error(getErrorMessage(e));
    }
  };

  const openEdit = (task: Task) => {
    setSelectedTask(task);
    setEditOpen(true);
  };

  const openDelete = (task: Task) => {
    setSelectedTask(task);
    setDeleteOpen(true);
  };

  if (!role || loading) {
    return (
      <div className="page">
        <div className="container">
          <div className="card p-6">
            <div className="h1">Loading…</div>
            <div className="subtle mt-1">Fetching role, tasks and socket…</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        {/* Header (modern card) */}
        <div className="card mb-5 p-4 md:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="h1">Real-time Task Board</h1>
                <span
                  className={`badge ${
                    isManager ? "badge-manager" : "badge-employee"
                  }`}
                >
                  {role}
                </span>
              </div>
              <div className="subtle mt-1">
                Live updates via WebSocket • Secure role-based actions
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isManager && (
                <button
                  className="btn-primary"
                  onClick={() => setCreateOpen(true)}
                  type="button"
                >
                  + Create task
                </button>
              )}

              {isManager && (
                <button
                  className="btn-outline"
                  onClick={onOpenUsers}
                  type="button"
                >
                  All Users
                </button>
              )}

              <button className="btn-outline" onClick={logout} type="button">
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Active Users */}
        <div className="mb-5">
          <ActiveUsers active={active} isManager={isManager} allUsers={users} />
        </div>

        {/* Filters (Status dropdown removed) */}
        <div className="card mb-5 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Search
              </label>
              <input
                className="input"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title / description…"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Assignee
              </label>
              <select
                className="select"
                value={assigneeFilter}
                onChange={(e) =>
                  setAssigneeFilter(
                    e.target.value === "all" ? "all" : Number(e.target.value)
                  )
                }
                disabled={!isManager}
              >
                <option value="all">
                  {isManager ? "All users" : "Manager only"}
                </option>
                {isManager &&
                  users
                    .filter((u) => u.role === "employee")
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.username} (#{u.id})
                      </option>
                    ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold">{filteredTasks.length}</span>{" "}
              tasks
            </div>

            <button
              className="btn-outline"
              onClick={() => {
                setQ("");
                setAssigneeFilter("all");
              }}
              type="button"
            >
              Clear filters
            </button>
          </div>
        </div>

        {/* Board */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <TaskColumn
            status="todo"
            tasks={grouped.todo}
            isManager={isManager}
            canEmployeeUpdate={isEmployee}
            onEmployeeStatusChange={isEmployee ? employeeUpdateStatus : undefined}
            onEdit={isManager ? openEdit : undefined}
            onDelete={isManager ? openDelete : undefined}
          />
          <TaskColumn
            status="in_progress"
            tasks={grouped.in_progress}
            isManager={isManager}
            canEmployeeUpdate={isEmployee}
            onEmployeeStatusChange={isEmployee ? employeeUpdateStatus : undefined}
            onEdit={isManager ? openEdit : undefined}
            onDelete={isManager ? openDelete : undefined}
          />
          <TaskColumn
            status="done"
            tasks={grouped.done}
            isManager={isManager}
            canEmployeeUpdate={isEmployee}
            onEmployeeStatusChange={isEmployee ? employeeUpdateStatus : undefined}
            onEdit={isManager ? openEdit : undefined}
            onDelete={isManager ? openDelete : undefined}
          />
        </div>

        {/* Modals */}
        {isManager && (
          <>
            <CreateTaskModal
              open={createOpen}
              onClose={() => setCreateOpen(false)}
              users={users}
              // ✅ avoid duplicate insert: rely on socket to add the new task
              onCreated={() => {
                setCreateOpen(false);
                toast.success("Task created");
              }}
            />

            <EditTaskModal
              open={editOpen}
              task={selectedTask}
              users={users}
              onClose={() => setEditOpen(false)}
              onSaved={(t) => {
                setTasks((prev) => upsertTask(prev, t));
                toast.success("Task updated");
              }}
            />

            <DeleteConfirmModal
              open={deleteOpen}
              task={selectedTask}
              onClose={() => setDeleteOpen(false)}
              onDeleted={(id) => {
                setTasks((prev) => prev.filter((x) => x.id !== id));
                toast.success("Task deleted");
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
