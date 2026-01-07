import { useEffect, useState } from "react";
import Login from "./pages/Login";
import Board from "./pages/Board";
import AllUsersPage from "./pages/AllUsersPage";
import { getToken, getRole } from "./auth/auth";

type View = "board" | "users";

export default function App() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [role, setRole] = useState<"manager" | "employee" | null>(null);
  const [view, setView] = useState<View>("board");

  useEffect(() => {
    (async () => {
      const token = await getToken();
      const isAuthed = !!token;
      setAuthed(isAuthed);

      if (isAuthed) {
        const r = await getRole(); // reads localforage key "role"
        setRole(r);
      } else {
        setRole(null);
      }
    })();
  }, []);

  if (authed === null) return <div style={{ padding: 16 }}>Loading...</div>;

  if (!authed) {
    return (
      <Login
        onLogin={async () => {
          setAuthed(true);
          const r = await getRole();
          setRole(r);
          setView("board");
        }}
      />
    );
  }

  // Authed
  if (view === "users") {
    return (
      <AllUsersPage
        role={role}
        onBack={() => setView("board")}
        onLogout={() => {
          setAuthed(false);
          setRole(null);
          setView("board");
        }}
      />
    );
  }

  return (
    <Board
      onLogout={() => {
        setAuthed(false);
        setRole(null);
        setView("board");
      }}
      onOpenUsers={() => setView("users")}
    />
  );
}
