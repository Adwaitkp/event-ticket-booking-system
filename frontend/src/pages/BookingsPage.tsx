import { useEffect, useState } from "react";
import type { ApiCall, Booking } from "../types";
export default function Bookings({
  call,
  back,
}: {
  call: ApiCall;
  back: () => void;
}) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  async function load() {
    try {
      setBookings(await call<Booking[]>("/bookings/me"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load bookings");
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function cancel(id: string) {
    try {
      await call(`/bookings/${id}/cancel`, { method: "POST" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to cancel");
    }
  }
  return (
    <section className="listing">
      <button className="link" onClick={back}>
        ← Back to events
      </button>
      <div className="section-head">
        <div>
          <span className="eyebrow">YOUR UPCOMING MOMENTS</span>
          <h2>My bookings</h2>
        </div>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {bookings.length === 0 && (
        <p>No bookings yet. Find an event to get started.</p>
      )}
      {bookings.map((b) => (
        <article className="booking" key={b._id}>
          <div>
            <small>{b.status.toUpperCase()}</small>
            <h3>{b.event?.name || "Event unavailable"}</h3>
            <p>
              {b.event
                ? `${b.event.venue} · ${new Date(b.event.date).toLocaleString()}`
                : ""}
            </p>
            <p>
              {b.tickets} {b.tickets === 1 ? "ticket" : "tickets"} · €
              {b.totalPrice.toFixed(2)}
            </p>
          </div>
          <button
            disabled={
              b.status !== "confirmed" ||
              !b.event ||
              new Date(b.event.date).getTime() <= Date.now()
            }
            onClick={() => void cancel(b._id)}
          >
            Cancel booking
          </button>
        </article>
      ))}
    </section>
  );
}
