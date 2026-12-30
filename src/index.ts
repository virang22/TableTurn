
import express, { Request, Response } from "express";
import orderRoutes from "./orders/order.routes";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("Welcome to TableTurn API!");
});

app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    status: "success",
    message: "TableTurn API is running",
  });
});

// Order Management API
app.use("/api/v1/orders", orderRoutes);

app.listen(PORT, () => {
  console.log(`TableTurn server running on port ${PORT}`);
});
