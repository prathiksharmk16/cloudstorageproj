import { useState } from "react";
import api, { setToken } from "./api";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleLogin() {
    try {
      setError("");
      console.log("Logging in with", email, password);

      const res = await api.post("/auth/login", {
        email,
        password
      });

      console.log("Login response:", res.data);

      setToken(res.data.token);
      onLogin(); // ✅ THIS MUST RUN

    } catch (err) {
      console.error("Login error:", err);
      setError(
        err.response?.data?.error || "Login failed"
      );
    }
  }

  return (
    <div className="box">
      <h2>Login</h2>

      <input
        placeholder="Email"
        value={email}
        onChange={e => setEmail(e.target.value)}
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={e => setPassword(e.target.value)}
      />

      <button onClick={handleLogin}>Login</button>

      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}
