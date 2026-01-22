import { useState } from "react";
import api from "./api";

export default function Auth({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/auth/login" : "/auth/register";

      const res = await api.post(endpoint, {
        email: email.trim(),
        password
      });

      const token = res.data?.token;
      if (!token) throw new Error("Token missing");

      // 🔹 LOGIN
      if (mode === "login") {
        localStorage.setItem("token", token);
        onLogin(token);
      }

      // 🔹 REGISTER
      if (mode === "register") {
        setSuccess("Account created successfully. Please login.");
        setMode("login");
        setPassword("");
      }

    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={styles.title}>
          {mode === "login" ? "Login" : "Sign Up"}
        </h2>

        {error && <p style={styles.error}>{error}</p>}
        {success && <p style={styles.success}>{success}</p>}

        <form onSubmit={submit}>
          <label style={styles.label}>Email</label>
          <input
            type="email"
            placeholder="Enter email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            style={styles.input}
          />

          <label style={styles.label}>Password</label>
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            style={styles.input}
          />

          <div style={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={showPassword}
              onChange={e => setShowPassword(e.target.checked)}
            />
            <span style={styles.checkboxText}>Show Password</span>
          </div>

          <button type="submit" style={styles.button} disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "SIGN IN"
              : "SIGN UP"}
          </button>
        </form>

        <div style={styles.switch}>
          {mode === "login" ? (
            <>
              Don&apos;t have an account?{" "}
              <span style={styles.link} onClick={() => setMode("register")}>
                Sign up
              </span>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <span style={styles.link} onClick={() => setMode("login")}>
                Login
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================= STYLES ================= */

const styles = {
  page: {
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#0f8aa1"
  },
  card: {
    width: "420px",
    background: "#fff",
    borderRadius: "12px",
    padding: "32px",
    boxShadow: "0 20px 40px rgba(0,0,0,0.25)"
  },
  title: {
    textAlign: "center",
    marginBottom: "20px",
    fontSize: "26px"
  },
  label: {
    display: "block",
    marginBottom: "6px",
    fontWeight: "600"
  },
  input: {
    width: "100%",
    padding: "12px",
    marginBottom: "16px",
    borderRadius: "4px",
    border: "1px solid #ddd",
    fontSize: "14px"
  },
  checkboxRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "18px"
  },
  checkboxText: {
    fontSize: "14px"
  },
  button: {
    width: "100%",
    padding: "14px",
    background: "#0f8aa1",
    color: "#fff",
    border: "none",
    fontSize: "15px",
    cursor: "pointer"
  },
  switch: {
    marginTop: "18px",
    textAlign: "center",
    fontSize: "14px"
  },
  link: {
    color: "#0f8aa1",
    cursor: "pointer",
    fontWeight: "600"
  },
  error: {
    color: "red",
    textAlign: "center",
    marginBottom: "10px"
  },
  success: {
    color: "green",
    textAlign: "center",
    marginBottom: "10px"
  }
};
