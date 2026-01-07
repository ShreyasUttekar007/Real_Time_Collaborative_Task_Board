import { useEffect, useMemo, useState } from "react";
import { api } from "../api/api";
import { getErrorMessage } from "../utils/error";
import { clearAuth } from "../auth/auth";
import toast from "react-hot-toast";

type Role = "manager" | "employee";
type TaskStatus = "todo" | "in_progress" | "done";

type UserRow = {
  id: number;
  username: string;
  role: Role;
};

type TaskRow = {
  id: number;
  title: string;
  status: TaskStatus;
  assigned_to: number | null;
};

function statusLabel(s: TaskStatus) {
  if (s === "todo") return "Todo";
  if (s === "in_progress") return "In Progress";
  return "Done";
}

function statusPillClass(s: TaskStatus) {
  if (s === "todo") return "bg-amber-100 text-amber-800";
  if (s === "in_progress") return "bg-blue-100 text-blue-800";
  return "bg-emerald-100 text-emerald-800";
}

export default function AllUsersPage(props: {
  role: Role | null;
  onBack: () => void;
  onLogout: () => void;
}) {
  const { role, onBack, onLogout } = props;

  const isManager = role === "manager";

  const [users, setUsers] = useState<UserRow[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [q, setQ] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [selected, setSelected] = useState<UserRow | null>(null);

  const refreshData = async () => {
    try {
      const [uRes, tRes] = await Promise.all([
        api.get("/users"),
        api.get("/tasks"),
      ]);
      setUsers(uRes.data.users || []);
      setTasks(tRes.data.tasks || []);
    } catch (e: unknown) {
      toast.error(getErrorMessage(e));
    }
  };

  useEffect(() => {
    if (!isManager) return;

    let cancelled = false;

    const run = async () => {
      try {
        const [uRes, tRes] = await Promise.all([
          api.get("/users"),
          api.get("/tasks"),
        ]);
        if (cancelled) return;
        setUsers(uRes.data.users || []);
        setTasks(tRes.data.tasks || []);
      } catch (e: unknown) {
        if (!cancelled) alert(getErrorMessage(e));
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isManager]);

  const tasksByUser = useMemo(() => {
    const map = new Map<
      number,
      {
        totalActive: number; // todo + in_progress only
        todo: number;
        in_progress: number;
        titlesActive: Array<{ id: number; title: string; status: TaskStatus }>;
      }
    >();

    for (const t of tasks) {
      if (!t.assigned_to) continue;

      const cur = map.get(t.assigned_to) ?? {
        totalActive: 0,
        todo: 0,
        in_progress: 0,
        titlesActive: [],
      };

      if (t.status === "todo" || t.status === "in_progress") {
        cur.totalActive += 1;
        cur[t.status] += 1;
        cur.titlesActive.push({ id: t.id, title: t.title, status: t.status });
      }

      map.set(t.assigned_to, cur);
    }

    return map;
  }, [tasks]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return users;
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(s) ||
        String(u.id).includes(s) ||
        u.role.toLowerCase().includes(s)
    );
  }, [users, q]);

  const doLogout = async () => {
    await clearAuth();
    onLogout();
  };

  if (!isManager) {
    return (
      <div className="page">
        <div className="container">
          <div className="card p-6">
            <div className="h1">Forbidden</div>
            <div className="subtle mt-1">
              Only managers can access All Users.
            </div>
            <div className="mt-4 flex gap-2">
              <button className="btn-outline" onClick={onBack} type="button">
                Back to board
              </button>
              <button className="btn-outline" onClick={doLogout} type="button">
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="card p-4 md:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="h1">All Users</div>
              <div className="subtle mt-1">
                Manager-only user management • Current tasks shows Todo + In
                Progress only
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button className="btn-outline" onClick={onBack} type="button">
                ← Back
              </button>
              <button
                className="btn-primary"
                onClick={() => setCreateOpen(true)}
                type="button"
              >
                + Create user
              </button>
              <button
                className="btn-outline"
                onClick={refreshData}
                type="button"
              >
                Refresh
              </button>
              <button className="btn-outline" onClick={doLogout} type="button">
                Logout
              </button>
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Search
            </label>
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by username / id / role…"
            />
          </div>

          {/* ✅ Table wrapper: allow tooltip to overflow and look premium */}
          <div className="relative mt-4 overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Header */}
            <div className="grid grid-cols-12 items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 text-[12px] font-semibold text-slate-600">
              <div className="col-span-2">User ID</div>
              <div className="col-span-5">Username</div>
              <div className="col-span-2">Role</div>
              <div className="col-span-2 text-center">Current tasks</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No users found.</div>
            ) : (
              filtered.map((u) => {
                const stats = tasksByUser.get(u.id);
                const activeTotal = stats?.totalActive ?? 0;
                const todoCount = stats?.todo ?? 0;
                const inProgCount = stats?.in_progress ?? 0;

                return (
                  <div
                    key={u.id}
                    className="grid grid-cols-12 items-center gap-2 px-5 py-3 text-sm text-slate-800 hover:bg-slate-50"
                  >
                    <div className="col-span-2 font-semibold text-slate-900">
                      #{u.id}
                    </div>

                    <div className="col-span-5 min-w-0 truncate">
                      {u.username}
                    </div>

                    <div className="col-span-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          u.role === "manager"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>

                    {/* ✅ Current tasks: ONLY counts, no badges */}
                    <div className="col-span-2 text-center">
                      {activeTotal === 0 ? (
                        <span className="text-xs text-slate-500">—</span>
                      ) : (
                        <div className="group relative inline-flex items-center justify-center">
                          <button
                            type="button"
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm hover:bg-slate-50"
                            title="Hover to see tasks"
                          >
                            {todoCount} Todo • {inProgCount} In Progress
                          </button>

                          {/* ✅ Tooltip: fixed positioning so it doesn't get cut */}
                          {stats && stats.titlesActive.length > 0 && (
                            <div className="fixed z-[9999] hidden w-96 group-hover:block">
                              {/* Anchor using CSS vars via inline style */}
                              <TooltipContent tasks={stats.titlesActive} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="col-span-1 flex justify-end gap-2">
                      <button
                        className="btn-outline px-3 py-1.5 text-xs"
                        onClick={() => {
                          setSelected(u);
                          setEditOpen(true);
                        }}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="btn-outline px-3 py-1.5 text-xs text-red-700"
                        onClick={() => {
                          setSelected(u);
                          setDelOpen(true);
                        }}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {createOpen && (
            <CreateUserModal
              onClose={() => setCreateOpen(false)}
              onCreated={(user) => setUsers((prev) => [...prev, user])}
            />
          )}

          {editOpen && selected && (
            <EditUserModal
              user={selected}
              onClose={() => setEditOpen(false)}
              onSaved={(user) =>
                setUsers((prev) =>
                  prev.map((x) => (x.id === user.id ? user : x))
                )
              }
            />
          )}

          {delOpen && selected && (
            <DeleteUserModal
              user={selected}
              onClose={() => setDelOpen(false)}
              onDeleted={(id) =>
                setUsers((prev) => prev.filter((x) => x.id !== id))
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Tooltip content: we mount as fixed so it won't be clipped by table containers.
 * We position it near the hovered element using mouse events.
 */
function TooltipContent(props: {
  tasks: Array<{ id: number; title: string; status: TaskStatus }>;
}) {
  const { tasks } = props;

  // We position fixed tooltip near cursor using pointer tracking
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      // Keep within viewport with simple padding
      const pad = 16;
      const w = 384; // w-96
      const h = 260; // approx max height
      const x = Math.min(e.clientX + 12, window.innerWidth - w - pad);
      const y = Math.min(e.clientY + 12, window.innerHeight - h - pad);
      setPos({ x, y });
    };

    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div
      style={{ left: pos.x, top: pos.y }}
      className="fixed z-[9999] w-96 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-700 shadow-xl"
    >
      <div className="mb-2 text-sm font-semibold text-slate-900">
        Assigned tasks ({tasks.length})
      </div>
      <div className="max-h-56 space-y-2 overflow-auto pr-1">
        {tasks.slice(0, 20).map((t) => (
          <div key={t.id} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate font-medium text-slate-900">
                #{t.id} • {t.title}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Status</div>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${statusPillClass(
                t.status
              )}`}
            >
              {statusLabel(t.status)}
            </span>
          </div>
        ))}
        {tasks.length > 20 && (
          <div className="pt-1 text-[11px] text-slate-500">
            +{tasks.length - 20} more…
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Modal Shell ---------- */

function ModalShell(props: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={props.onClose}
      />
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold text-slate-900">
              {props.title}
            </div>
            {props.subtitle && (
              <div className="mt-1 text-sm text-slate-600">
                {props.subtitle}
              </div>
            )}
          </div>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
            onClick={props.onClose}
            type="button"
          >
            ✕
          </button>
        </div>
        <div className="mt-4">{props.children}</div>
      </div>
    </div>
  );
}

/* ---------- Create User ---------- */

function CreateUserModal(props: {
  onClose: () => void;
  onCreated: (user: UserRow) => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("employee");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!username.trim()) return setErr("Username is required.");
    if (!password.trim()) return setErr("Password is required.");

    try {
      setLoading(true);
      const res = await api.post("/users", { username, password, role });
      props.onCreated(res.data.user);
      props.onClose();
    } catch (e: unknown) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      title="Create user"
      subtitle="Manager-only action"
      onClose={props.onClose}
    >
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Username
          </label>
          <input
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Password
          </label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Role
          </label>
          <select
            className="select"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            <option value="employee">employee</option>
            <option value="manager">manager</option>
          </select>
        </div>

        {err && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {err}
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={props.onClose} type="button">
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={loading}
            type="button"
          >
            {loading ? "Creating…" : "Create"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ---------- Edit User ---------- */

function EditUserModal(props: {
  user: UserRow;
  onClose: () => void;
  onSaved: (user: UserRow) => void;
}) {
  const [username, setUsername] = useState(props.user.username);
  const [role, setRole] = useState<Role>(props.user.role);
  const [password, setPassword] = useState(""); // optional
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!username.trim()) return setErr("Username is required.");

    try {
      setLoading(true);
      const body: { username: string; role: Role; password?: string } = {
        username: username.trim(),
        role,
      };
      if (password.trim()) body.password = password.trim();

      const res = await api.put(`/users/${props.user.id}`, body);
      props.onSaved(res.data.user);
      props.onClose();
    } catch (e: unknown) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      title="Edit user"
      subtitle={`User #${props.user.id}`}
      onClose={props.onClose}
    >
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Username
          </label>
          <input
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Role
          </label>
          <select
            className="select"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            <option value="employee">employee</option>
            <option value="manager">manager</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            New password (optional)
          </label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {err && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {err}
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={props.onClose} type="button">
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={loading}
            type="button"
          >
            {loading ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ---------- Delete User ---------- */

function DeleteUserModal(props: {
  user: UserRow;
  onClose: () => void;
  onDeleted: (id: number) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    try {
      setLoading(true);
      const res = await api.delete(`/users/${props.user.id}`);
      props.onDeleted(res.data.id);
      props.onClose();
    } catch (e: unknown) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      title="Delete user"
      subtitle="This cannot be undone."
      onClose={props.onClose}
    >
      <div className="text-sm text-slate-700">
        Delete <span className="font-semibold">{props.user.username}</span> (#
        {props.user.id})?
      </div>

      {err && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {err}
        </div>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-outline" onClick={props.onClose} type="button">
          Cancel
        </button>
        <button
          className="btn-primary"
          onClick={submit}
          disabled={loading}
          type="button"
        >
          {loading ? "Deleting…" : "Delete"}
        </button>
      </div>
    </ModalShell>
  );
}
