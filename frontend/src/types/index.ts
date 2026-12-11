export type User = { id: string; name: string; role: string };
export type Session = { token: string; user: User };
export type Event = {
  _id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  date: string;
  price: number;
  seatsAvailable: number;
};
export type Booking = {
  _id: string;
  event: Pick<Event, "name" | "venue" | "date"> | null;
  tickets: number;
  totalPrice: number;
  status: string;
  createdAt: string;
};
export type ApiCall = <T = unknown>(
  path: string,
  options?: RequestInit,
) => Promise<T>;
