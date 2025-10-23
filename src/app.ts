import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import { logError } from "./middlewares/logger";

const app = express();
const PORT: number = parseInt(process.env.PORT || "8080");

const initializeApp = async () => {
  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok" });
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  });

  const server = app.listen(PORT, "0.0.0.0", () =>
    console.log(`Server running on port ${PORT}`)
  );

  // Set up error handlers
  process.on("unhandledRejection", async (error: any) => {
    logError(error);
  });

  process.on("uncaughtException", async (err: any) => {
    logError(err);
  });

  return server;
};

initializeApp();

export default app;
