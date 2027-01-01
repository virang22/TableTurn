import type { ErrorRequestHandler } from "express";

export class OrderApiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export const orderApiErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) { next(error); return; }
  if (error instanceof OrderApiError) {
    res.status(error.status).json({ status: "error", message: error.message }); return;
  }
  if (error && typeof error === "object" && error.code === "P2034") {
    res.status(409).json({ status: "error", message: "Concurrent order conflict; retry" }); return;
  }
  res.status(500).json({ status: "error", message: "Unable to process order" });
};
