import { useState } from "react";
export default function SearchFilters({
  search,
}: {
  search: (filters: Record<string, string>) => void;
}) {
  const [filters, setFilters] = useState({
    name: "",
    venue: "",
    category: "",
    startDate: "",
    endDate: "",
    minPrice: "",
    maxPrice: "",
  });
  return (
    <form
      className="filters search-filters"
      onSubmit={(e) => {
        e.preventDefault();
        search(filters);
      }}
    >
      {(
        [
          "name",
          "venue",
          "category",
          "startDate",
          "endDate",
          "minPrice",
          "maxPrice",
        ] as const
      ).map((key) => (
        <label key={key}>
          {
            {
              name: "Event name",
              venue: "Venue",
              category: "Category",
              startDate: "From date",
              endDate: "To date",
              minPrice: "Minimum price",
              maxPrice: "Maximum price",
            }[key]
          }
          <input
            type={
              key.includes("Date")
                ? "date"
                : key.includes("Price")
                  ? "number"
                  : "text"
            }
            min={key.includes("Price") ? 0 : undefined}
            value={filters[key]}
            onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
          />
        </label>
      ))}
      <button>Find events ↗</button>
    </form>
  );
}
