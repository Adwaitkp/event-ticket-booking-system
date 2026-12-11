import { useEffect, useState, type FormEvent } from "react";
import type { ApiCall, Event } from "../types";
import EventForm from "../components/EventForm";
const blank = {
  code: "",
  name: "",
  venue: "",
  category: "",
  date: "",
  price: "",
  seatsAvailable: "",
};
export default function Admin({
  call,
  back,
}: {
  call: ApiCall;
  back: () => void;
}) {
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");
  async function load() {
    try {
      setEvents(await call<Event[]>("/events"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load events");
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await call(editing ? `/events/${editing}` : "/events", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          ...form,
          date: new Date(form.date).toISOString(),
          price: Number(form.price),
          seatsAvailable: Number(form.seatsAvailable),
        }),
      });
      setForm(blank);
      setEditing("");
      setError("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    }
  }
  async function action(path: string, method: string, body?: unknown) {
    try {
      await call(path, {
        method,
        body: body ? JSON.stringify(body) : undefined,
      });
      await load();
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    }
  }
  return (
    <section className="listing">
      <button className="link" onClick={back}>
        ← Back to events
      </button>
      <div className="section-head">
        <div>
          <span className="eyebrow">HOST SOMETHING GREAT</span>
          <h2>Manage events</h2>
        </div>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <EventForm
        value={form}
        onChange={setForm}
        onSubmit={save}
        editing={Boolean(editing)}
        onCancel={() => {
          setEditing("");
          setForm(blank);
        }}
      />
      <h2>Upcoming events</h2>
      {events.map((e) => (
        <article className="booking" key={e._id}>
          <div>
            <h3>{e.name}</h3>
            <p>
              {e.code} · {e.seatsAvailable} seats
            </p>
          </div>
          <div>
            <button
              onClick={() => {
                setEditing(e._id);
                const local = new Date(
                  new Date(e.date).getTime() -
                    new Date().getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 16);
                setForm({
                  code: e.code,
                  name: e.name,
                  venue: e.venue,
                  category: e.category,
                  date: local,
                  price: String(e.price),
                  seatsAvailable: String(e.seatsAvailable),
                });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Edit
            </button>{" "}
            <button
              onClick={() => {
                const s = window.prompt("How many seats to add?");
                if (s !== null)
                  void action(`/events/${e._id}/add-seats`, "POST", {
                    seats: Number(s),
                  });
              }}
            >
              Add seats
            </button>{" "}
            <button
              onClick={() => {
                if (window.confirm(`Delete ${e.name}?`))
                  void action(`/events/${e._id}`, "DELETE");
              }}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
