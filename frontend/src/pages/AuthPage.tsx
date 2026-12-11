import { useState, type FormEvent } from "react";
import { authenticate } from "../services/api";
import type { Session } from "../types";
export default function AuthPage({
  onLogin,
}: {
  onLogin: (session: Session) => void;
}) {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      onLogin(await authenticate(register, { name, email, password }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect");
    }
  }
  return (
    <section className="auth-layout">
      <div className="intro">
        <span className="eyebrow">MAKE ROOM FOR MOMENTS</span>
        <h1>
          Go where the <em>stories</em> happen.
        </h1>
        <p>Find your next unforgettable experience, and make it yours.</p>
      </div>
      <form className="panel" onSubmit={submit}>
        <span className="eyebrow">YOUR ALL-ACCESS PASS</span>
        <h2>{register ? "Join the gathering." : "Welcome back."}</h2>
        <p>
          {register
            ? "Create an account to start booking."
            : "Sign in to find something worth showing up for."}
        </p>
        {register && (
          <label>
            Name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit">
          {register ? "Create account" : "Sign in"} <span>↗</span>
        </button>
        <p className="switch">
          {register ? "Already have an account?" : "New around here?"}{" "}
          <button
            type="button"
            className="link"
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register ? "Sign in" : "Create an account"}
          </button>
        </p>
      </form>
    </section>
  );
}
