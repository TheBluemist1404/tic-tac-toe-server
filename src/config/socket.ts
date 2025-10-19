import { Server as HttpServer } from "http";
import { Server } from "socket.io";

let io: Server | null = null;

/**
 * Initialize a singleton Socket.IO server and attach common listeners.
 */
export const initializeSocket = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL ?? "http://localhost:5173",
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on(
      "room:join",
      ({ roomId }: { roomId: string }, ack?: (res: any) => void) => {
        console.log(`socket ${socket.id} join room ${roomId}`);
        // socket.join(roomId);

        if (typeof roomId !== "string" || !roomId.trim()) {
          return ack?.({ ok: false, error: "Invalid roomId" });
        }

        // Check current members in this process
        const room = io?.sockets.adapter.rooms.get(roomId);
        const count = room ? room.size : 0;

        if (count >= 2) {
          return ack?.({ ok: false, error: "Room is full" });
        }

        // Join and assign role
        socket.join(roomId);
        const role: "Odd" | "Even" = count === 0 ? "Odd" : "Even";
        ack?.({ ok: true, role, players: count + 1 });

        // Notify the other side that someone joined
        socket.to(roomId).emit("room:opponent-joined");

        console.log(
          `Socket ${socket.id} joined ${roomId} as ${role} (players: ${
            count + 1
          })`
        );
      }
    );

    // socket.on("game:move", ({ newBoard, roomId }) => {
    //   console.log(newBoard, roomId);
    //   io?.to(roomId).emit("game:move", newBoard);
    // });

    socket.on("game:reset", ({roomId})=>{
      console.log("Reset game for room ", roomId);
      io?.to(roomId).emit("game:reset");
    })

    socket.on("game:move", ({ row, col, roomId }) => {
      console.log(row, col, roomId);
      io?.to(roomId).emit("game:move", {row, col});
    });

    socket.on("game:result", ({ result, roomId }) => {
      console.log("game result: ", result);
      io?.to(roomId).emit("game:result", result);
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  io.of("/").adapter.on("join-room", (roomId, id) => {
    // Ignore auto-created private rooms (each socket has its own private room equal to its id)
    if (roomId === id) return;
    const room = io?.sockets.adapter.rooms.get(roomId);
    const count = room ? room.size : 0;
    console.log(count)
    if (count === 2) {
      io?.to(roomId).emit("game:start");
    }

    console.log(`Start game at room ${roomId}`);
  });

  io.of("/").adapter.on("leave-room", (roomId, id) => {
    // Ignore auto-created private rooms (each socket has its own private room equal to its id)
    if (roomId === id) return;
    const room = io?.sockets.adapter.rooms.get(roomId);
    const count = room ? room.size : 0;
    if (count === 1) {
      io?.to(roomId).emit("single-room");
    }

    console.log(`${id} leaves room ${room}`);
  });

  return io;
};

export const getIo = () => {
  if (!io) {
    throw new Error(
      "Socket.io has not been initialized. Call initSocket() first."
    );
  }

  return io;
};
