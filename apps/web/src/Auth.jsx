import { useState } from "react";
import api from "./api";

export default function Auth({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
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

      localStorage.setItem("token", token);
      onLogin(token);
    } catch (err) {
      setError(
        err.response?.data?.error || "Authentication failed"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Welcome Back!</h1>

        {error && <p style={styles.error}>{error}</p>}

        <form onSubmit={submit}>
          {/* EMAIL */}
          <div style={styles.inputBox}>
            <span style={styles.icon}>👤</span>
            <input
              style={styles.input}
              type="email"
              placeholder="Email or Username"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          {/* PASSWORD */}
          <div style={styles.inputBox}>
            <span style={styles.icon}>🔒</span>
            <input
              style={styles.input}
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <span style={styles.forgot}>Forgot Password?</span>
          </div>

          {/* BUTTON */}
          <button style={styles.loginBtn} disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Login"
              : "Sign Up"}
          </button>
        </form>

        {/* SWITCH */}
        <div style={styles.switch}>
          {mode === "login" ? (
            <>
              Don’t have an account?{" "}
              <span
                style={styles.link}
                onClick={() => setMode("register")}
              >
                Sign Up
              </span>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <span
                style={styles.link}
                onClick={() => setMode("login")}
              >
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
    background: "#f9fafb" // clean light background
  },
  card: {
    width: "380px",
    background: "#ffffff",
    borderRadius: "16px",
    padding: "28px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.12)"
  },
  title: {
    textAlign: "center",
    marginBottom: "20px",
    fontSize: "28px",
    fontWeight: "700",
    color: "#1f2937"
  },
  error: {
    color: "red",
    textAlign: "center",
    marginBottom: "10px"
  },
  inputBox: {
    display: "flex",
    alignItems: "center",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "10px",
    marginBottom: "14px",
    position: "relative",
    background: "#fff"
  },
  icon: {
    marginRight: "8px",
    fontSize: "18px"
  },
  input: {
    border: "none",
    outline: "none",
    width: "100%",
    fontSize: "15px"
  },
  forgot: {
    position: "absolute",
    right: "10px",
    fontSize: "12px",
    color: "#2563eb",
    cursor: "pointer"
  },
  loginBtn: {
    width: "100%",
    padding: "12px",
    borderRadius: "10px",
    border: "none",
    background: "linear-gradient(180deg, #3b82f6, #2563eb)",
    color: "#fff",
    fontSize: "16px",
    cursor: "pointer",
    marginTop: "6px"
  },
  switch: {
    textAlign: "center",
    marginTop: "16px",
    fontSize: "14px",
    color: "#374151"
  },
  link: {
    color: "#2563eb",
    cursor: "pointer",
    fontWeight: "600"
  }
};
