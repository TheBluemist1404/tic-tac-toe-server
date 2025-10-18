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

    socket.on("room:join", ({roomId}) => {
      console.log(`socket ${socket.id} join room ${roomId}`);
      socket.join(roomId);
    })

    socket.on("game:move", ({newBoard, roomId}) => {
      console.log(newBoard, roomId);
      io?.to(roomId).emit("game:move", newBoard)
    })

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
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
