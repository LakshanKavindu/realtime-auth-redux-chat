import express, { Request, Response } from "express";
import cors from "cors";
import http from "http";
import { Server, Socket } from "socket.io";

type User = {
  id: string;
  username: string;
};

type LoginRequestBody = {
  username: string;
  password: string;
};

type ChatMessage = {
  id: string;
  text: string;
  sender: string;
  createdAt: string;
};

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
  },
});

const onlineUsers = new Map<string, User>();

function createDemoToken(user: User): string {
  return `demo-token-${user.id}-${user.username}`;
}

function getUserFromToken(token: string): User | null {
  if (!token.startsWith("demo-token-")) {
    return null;
  }

  const parts = token.split("-");

  const id = parts[2];
  const username = parts.slice(3).join("-");

  if (!id || !username) {
    return null;
  }

  return {
    id,
    username,
  };
}

app.get("/", (req: Request, res: Response) => {
  res.send("Server is running");
});

app.post(
  "/login",
  (req: Request<{}, {}, LoginRequestBody>, res: Response) => {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: "Username and password are required",
      });
    }

    const user: User = {
      id: Date.now().toString(),
      username,
    };

    const token = createDemoToken(user);

    return res.json({
      user,
      token,
    });
  }
);

io.use((socket, next) => {
  const token = socket.handshake.auth.token;

  if (typeof token !== "string") {
    return next(new Error("No token provided"));
  }

  const user = getUserFromToken(token);

  if (!user) {
    return next(new Error("Invalid token"));
  }

  socket.data.user = user;

  next();
});

io.on("connection", (socket: Socket) => {
  const user = socket.data.user as User;

  onlineUsers.set(socket.id, user);

  console.log(`${user.username} connected`);

  io.emit("server:onlineUsers", onlineUsers.size);

  socket.emit("server:notification", {
    message: `Welcome ${user.username}`,
  });

  socket.broadcast.emit("server:notification", {
    message: `${user.username} joined the chat`,
  });

  socket.on("client:message", (text: string) => {
    const message: ChatMessage = {
      id: Date.now().toString(),
      text,
      sender: user.username,
      createdAt: new Date().toISOString(),
    };

    io.emit("server:message", message);
  });

  socket.on("disconnect", () => {
    onlineUsers.delete(socket.id);

    console.log(`${user.username} disconnected`);

    io.emit("server:onlineUsers", onlineUsers.size);

    socket.broadcast.emit("server:notification", {
      message: `${user.username} left the chat`,
    });
  });
});

const PORT = 5000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});