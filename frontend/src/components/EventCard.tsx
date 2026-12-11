import type { Event } from "../types";
export default function EventCard({
  event,
  index,
  onBook,
}: {
  event: Event;
  index: number;
  onBook: (event: Event) => void;
}) {
  return (
    <article className="event">
      <div className={`event-art art-${index % 3}`}>
        <span>{event.category}</span>
        <b>✳</b>
      </div>
      <div className="event-body">
        <small>{new Date(event.date).toLocaleString()}</small>
        <h3>{event.name}</h3>
        <p>⌖ {event.venue}</p>
        <div className="event-bottom">
          <div>
            <strong>€{event.price.toFixed(2)}</strong>
            <small>{event.seatsAvailable} seats left</small>
          </div>
          <button
            disabled={
              event.seatsAvailable < 1 ||
              new Date(event.date).getTime() <= Date.now()
            }
            onClick={() => onBook(event)}
          >
            Book ↗
          </button>
        </div>
      </div>
    </article>
  );
}
