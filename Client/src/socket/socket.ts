import { io, Socket } from "socket.io-client";
import { getToken } from "../auth/auth";

let socket: Socket | null = null;

export const connectSocket = async () => {
  const token = await getToken();
  if (!token) throw new Error("No token for socket connection");

  socket = io(import.meta.env.VITE_SOCKET_URL, {
    auth: { token },
    transports: ["websocket"],
  });

  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
