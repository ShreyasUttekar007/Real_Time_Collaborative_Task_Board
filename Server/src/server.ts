import http from "http";
import dotenv from "dotenv";
import { Server } from "socket.io";
import app from "./app";
import { setIO } from "./sockets/io";
import { verifyToken } from "./utils/jwt";

dotenv.config();

const PORT = Number(process.env.PORT || 5000);

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "*",
    credentials: true,
  },
});

setIO(io);

// socket.id -> user info
const activeUsers = new Map<
  string,
  { userId: number; role: "manager" | "employee" }
>();

const broadcastActiveUsers = () => {
  io.emit("active_users_update", {
    count: activeUsers.size,
    users: Array.from(activeUsers.values()),
  });
};

io.on("connection", (socket) => {
  try {
    const token = socket.handshake.auth?.token as string | undefined;

    if (!token) {
      socket.disconnect(true);
      return;
    }

    const payload = verifyToken(token);
    activeUsers.set(socket.id, { userId: payload.userId, role: payload.role });

    console.log("✅ Socket authed:", socket.id, payload);

    broadcastActiveUsers();

    socket.on("disconnect", () => {
      activeUsers.delete(socket.id);
      broadcastActiveUsers();
      console.log("❌ Socket disconnected:", socket.id);
    });
  } catch (err) {
    socket.disconnect(true);
  }
});

httpServer.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
