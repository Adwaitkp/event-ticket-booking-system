import { useState } from "react";
import Header from "./components/Header";
import Navigation, { type Page } from "./components/Navigation";
import AuthPage from "./pages/AuthPage";
import EventsPage from "./pages/EventsPage";
import BookingsPage from "./pages/BookingsPage";
import AdminPage from "./pages/AdminPage";
import { createApi } from "./services/api";
import type { Session } from "./types";
import "./App.css";

function savedSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem("session") || "null");
  } catch {
    return null;
  }
}
export default function App() {
  const [session, setSession] = useState<Session | null>(savedSession);
  const [page, setPage] = useState<Page>("events");
  function login(value: Session) {
    localStorage.setItem("session", JSON.stringify(value));
    setSession(value);
  }
  function logout() {
    localStorage.removeItem("session");
    setSession(null);
    setPage("events");
  }
  const api = session ? createApi(session.token) : null;
  return (
    <main className="shell">
      <Header />
      {session && api ? (
        <>
          <Navigation
            user={session.user}
            onNavigate={setPage}
            onLogout={logout}
          />
          {page === "events" ? (
            <EventsPage call={api} />
          ) : page === "bookings" ? (
            <BookingsPage call={api} back={() => setPage("events")} />
          ) : (
            <AdminPage call={api} back={() => setPage("events")} />
          )}
        </>
      ) : (
        <AuthPage onLogin={login} />
      )}
    </main>
  );
}
