import http from "http";
import app from "./app";
import { initializeSocket } from "./config/socket";

const PORT = process.env.PORT || 3000;

const bootstrap = async () => {
  // await connect() // connect to db

  const server = http.createServer(app);

  initializeSocket(server);

  server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
};

bootstrap();
