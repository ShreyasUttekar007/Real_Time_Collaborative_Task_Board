import localforage from "localforage";

localforage.config({
  name: "taskboard",
  storeName: "auth",
});

type Role = "manager" | "employee";

export const setAuth = async (token: string, role: Role) => {
  await localforage.setItem("token", token);
  await localforage.setItem("role", role);
};

export const clearAuth = async () => {
  await localforage.removeItem("token");
  await localforage.removeItem("role");
};

export const getToken = async () => {
  return (await localforage.getItem<string>("token")) || null;
};

export const getRole = async () => {
  return (await localforage.getItem<Role>("role")) || null;
};
