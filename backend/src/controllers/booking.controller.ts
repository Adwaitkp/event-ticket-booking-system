import { z } from "zod";
import { asyncHandler } from "../middleware/http";
import * as bookings from "../services/booking.service";
export const book = asyncHandler(async (req, res) => {
  const p = z.number().int().min(1).safeParse(req.body.tickets);
  if (!p.success)
    return res
      .status(400)
      .json({ error: "Tickets must be a positive whole number" });
  return res
    .status(201)
    .json(
      await bookings.bookTickets(String(req.params.id), req.user!.id, p.data),
    );
});
export const list = asyncHandler(async (req, res) =>
  res.json(await bookings.listBookings(req.user!.id)),
);
export const cancel = asyncHandler(async (req, res) =>
  res.json(await bookings.cancelBooking(String(req.params.id), req.user!.id)),
);
