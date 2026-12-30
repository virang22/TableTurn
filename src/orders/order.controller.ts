
import { Request, Response } from "express";
import { createOrder } from "./order.service";

// Temporary sample prices for local development only.
const menuPrices = new Map<string, number>([
  ["ND505", 300],
  ["ND523", 360],
  ["ND536", 60],
]);

export function createOrderController(
  req: Request,
  res: Response
): void {

  try {
    const order = createOrder(req.body, menuPrices);

    res.status(201).json({
      status: "success",
      message: "Order created successfully",
      data: order,
    });

  } catch (error: unknown) {

    const message =
      error instanceof Error
        ? error.message
        : "Unable to create order";

    res.status(400).json({
      status: "error",
      message,
    });
  }
}
