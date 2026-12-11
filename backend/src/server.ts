import "dotenv/config";
import mongoose from "mongoose";
import { app } from "./app";

async function main() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET)
    throw new Error("MONGO_URI and JWT_SECRET are required");
  await mongoose.connect(process.env.MONGO_URI);
  app.listen(Number(process.env.PORT || 3000), () =>
    console.log(`API listening on port ${process.env.PORT || 3000}`),
  );
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
