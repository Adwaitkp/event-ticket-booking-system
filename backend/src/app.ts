import express from "express";
import cors from "cors";
import { authenticate } from "./middleware/auth";
import { errorHandler } from "./middleware/http";
import { authRouter } from "./routes/auth.routes";
import { eventsRouter } from "./routes/event.routes";
import { bookingsRouter } from "./routes/booking.routes";

export const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/events", authenticate, eventsRouter);
app.use("/api/bookings", authenticate, bookingsRouter);
app.use(errorHandler);
