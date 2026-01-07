import { useMemo, useState } from "react";
import type { User } from "../types/user";

type ActiveUsersPayload = {
  count: number;
  users: Array<{ userId: number; role: string }>;
};

export default function ActiveUsers(props: {
  active: ActiveUsersPayload;
  isManager: boolean;
  allUsers: User[];
}) {
  const { active, allUsers } = props;
  const [open, setOpen] = useState(false);

  const { managers, employees, list } = useMemo(() => {
    const managers = active.users.filter((u) => u.role === "manager").length;
    const employees = active.users.filter((u) => u.role === "employee").length;

    const map = new Map<number, User>();
    for (const u of allUsers) map.set(u.id, u);

    const list = active.users.map((u) => {
      const user = map.get(u.userId);
      return {
        id: u.userId,
        role: u.role,
        username: user?.username ?? `User #${u.userId}`,
      };
    });

    return { managers, employees, list };
  }, [active, allUsers]);

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-900">Active users</div>
          <div className="text-xs text-slate-600">
            Real-time presence • {active.count} online
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
            Managers: {managers}
          </span>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
            Employees: {employees}
          </span>

          <button
            className="btn-outline"
            onClick={() => setOpen((v) => !v)}
            type="button"
          >
            {open ? "Hide" : "View"}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 max-h-56 overflow-auto rounded-2xl border border-slate-200 bg-white p-2">
          {list.length === 0 ? (
            <div className="p-3 text-sm text-slate-500">No active users.</div>
          ) : (
            <div className="flex flex-col">
              {list.map((u) => (
                <div
                  key={`${u.id}-${u.role}`}
                  className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <div className="text-sm font-medium text-slate-800">
                      {u.username}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                      u.role === "manager"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
