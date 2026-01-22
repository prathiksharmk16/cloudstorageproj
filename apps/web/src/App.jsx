import { useState } from "react";
import Drive from "./Drive";
import Auth from "./Auth";

export default function App() {
  const [token, setToken] = useState(
    localStorage.getItem("token")
  );

  function handleLogin(token) {
    localStorage.setItem("token", token);
    setToken(token);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setToken(null);
  }

  if (!token) {
    return <Auth onLogin={handleLogin} />;
  }

  return <Drive onLogout={handleLogout} />;
}
