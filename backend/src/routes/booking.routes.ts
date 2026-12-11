import { Router } from "express";
import * as bookings from "../controllers/booking.controller";
import { validId } from "../middleware/http";
export const bookingsRouter = Router();
bookingsRouter.get("/me", bookings.list);
bookingsRouter.post("/:id/cancel", validId, bookings.cancel);
