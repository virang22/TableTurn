
import express, { Request, Response } from "express";
import { PrismaClient } from "./generated/prisma/client";

const prisma = new PrismaClient();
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

function onSale(timeSlot: string | null, at: Date) {
  if (!timeSlot) return true;
  const timeZone = "Asia/Kolkata";
  const day = at.toLocaleDateString("en-US", { timeZone, weekday: "short" });
  const hour = Number(at.toLocaleTimeString("en-GB", { timeZone, hourCycle: "h23" }).slice(0, 2));
  if (timeSlot === "Friday only") return day === "Fri";
  if (timeSlot === "Friday and Sunday morning") return (day === "Fri" || day === "Sun") && hour < 12;
  return false;
}

app.get("/api/v1/outlets/:id/menu", async (req: Request, res: Response) => {
  // ?at= is only for testing other days; ignored in production
  const test = process.env.NODE_ENV !== "production" ? req.query.at : undefined;
  const at = test ? new Date(String(test)) : new Date();
  const items = await prisma.menuItem.findMany({
    where: { company: "Nawabi Dastarkhwan", outlet: String(req.params.id).toUpperCase() },
  });
  res.json(items.filter((item) => onSale(item.timeSlot, at)));
});
// Order Management API
app.use("/api/v1/orders", orderRoutes);

app.listen(PORT, () => {
  console.log(`TableTurn server running on port ${PORT}`);
});
