import type { NextFunction, Request, Response } from "express";

import logger from "../logger";
import { sanitize } from "../utils/sensitiveData";

export class HTTPError extends Error {
  _stack: string | undefined;

  constructor(
    public code: number,
    public error: string,
    public displayMessage?: any
  ) {
    super(displayMessage);
    const _prepareStackTrace = Error.prepareStackTrace;

    Error.prepareStackTrace = (error, stacks) => {
      stacks.forEach((stack) => {
        stack.getLineNumber();
        stack.getColumnNumber();
      });

      this._stack = this.stack;
    };

    Error.prepareStackTrace = _prepareStackTrace;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  // Skip logging for health ping
  if (req.url === "/healthz") {
    return next();
  }
  logger.info({ method: req.method, url: req.url }, "Incoming request");
  next();
}

export function logError(
  error: HTTPError,
  context?: Record<string, unknown>
): void {
  logger.error(
    { err: error, ...sanitize(context || {}) },
    error.message || "Unexpected error"
  );
}
