import pino from "pino";

const isLocal = process.env.ENV === "LOCAL";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  ...(isLocal
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
});

export default logger;
