import type { FormEvent } from "react";
export type EventFormValues = {
  code: string;
  name: string;
  venue: string;
  category: string;
  date: string;
  price: string;
  seatsAvailable: string;
};
export default function EventForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  editing,
}: {
  value: EventFormValues;
  onChange: (value: EventFormValues) => void;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
  editing: boolean;
}) {
  return (
    <form className="panel admin-form" onSubmit={onSubmit}>
      <h2>{editing ? "Edit event" : "Create event"}</h2>
      <div className="fields">
        {(
          [
            "code",
            "name",
            "venue",
            "category",
            "date",
            "price",
            "seatsAvailable",
          ] as const
        ).map((field) => (
          <label key={field}>
            {field === "seatsAvailable"
              ? "Seats available"
              : field[0].toUpperCase() + field.slice(1)}
            <input
              required
              type={
                field === "date"
                  ? "datetime-local"
                  : field === "price" || field === "seatsAvailable"
                    ? "number"
                    : "text"
              }
              min={
                field === "price" || field === "seatsAvailable" ? 0 : undefined
              }
              step={field === "price" ? "0.01" : undefined}
              value={value[field]}
              onChange={(e) => onChange({ ...value, [field]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <button type="submit">
        {editing ? "Save changes" : "Create event"} ↗
      </button>
      {editing && (
        <button type="button" className="link" onClick={onCancel}>
          Cancel editing
        </button>
      )}
    </form>
  );
}
