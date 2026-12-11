import type { User } from "../types";
export type Page = "events" | "bookings" | "admin";
export default function Navigation({
  user,
  onNavigate,
  onLogout,
}: {
  user: User;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
}) {
  return (
    <nav className="nav">
      <button className="link" onClick={() => onNavigate("events")}>
        Discover
      </button>
      <button className="link" onClick={() => onNavigate("bookings")}>
        My bookings
      </button>
      {user.role === "admin" && (
        <button className="link" onClick={() => onNavigate("admin")}>
          Manage events
        </button>
      )}
      <span>Hi, {user.name}</span>
      <button className="link" onClick={onLogout}>
        Sign out
      </button>
    </nav>
  );
}
