import mongoose, { Schema } from "mongoose";

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, required: true },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);
export const Event = mongoose.model("Event", eventSchema);
