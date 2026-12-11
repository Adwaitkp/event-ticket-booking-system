import { useEffect, useState } from "react";
import type { ApiCall, Event } from "../types";
import SearchFilters from "../components/SearchFilters";
import EventCard from "../components/EventCard";
export default function EventsPage({ call }: { call: ApiCall }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function load(values = filters) {
    try {
      const params = new URLSearchParams();
      Object.entries(values).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });
      setEvents(await call<Event[]>(`/events/search?${params}`));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load events");
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function book(event: Event) {
    const value = window.prompt("How many tickets?", "1");
    if (value === null) return;
    try {
      await call(`/events/${event._id}/book`, {
        method: "POST",
        body: JSON.stringify({ tickets: Number(value) }),
      });
      setNotice("Booking confirmed!");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed");
    }
  }
  return (
    <>
      <section className="hero">
        <span className="eyebrow">A LITTLE SOMETHING TO LOOK FORWARD TO</span>
        <h1>
          Make time for <em>good times.</em>
        </h1>
        <p>
          Discover the people, places and performances worth showing up for.
        </p>
      </section>
      <section className="listing">
        <div className="section-head">
          <div>
            <span className="eyebrow">YOUR NEXT GREAT STORY</span>
            <h2>Upcoming events</h2>
          </div>
          <span>{events.length} experiences</span>
        </div>
        <SearchFilters
          search={(values) => {
            setFilters(values);
            void load(values);
          }}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <div className="grid">
          {events.map((event, index) => (
            <EventCard
              key={event._id}
              event={event}
              index={index}
              onBook={book}
            />
          ))}
        </div>
        {events.length === 0 && <p>No events found. Try another search.</p>}
      </section>
    </>
  );
}
