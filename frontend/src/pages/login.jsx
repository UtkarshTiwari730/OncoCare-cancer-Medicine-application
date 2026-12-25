
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function Login() {
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState("patient");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Load the saved email for the selected account type
  useEffect(() => {
    const savedEmail = localStorage.getItem(
      `oncoCare_${accountType}_email`
    );

    setEmail(savedEmail || "");
  }, [accountType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const contentType = response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error("Invalid backend response. Check your server.");
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      if (!data.token || !data.user) {
        throw new Error("Login response is incomplete.");
      }

      // Make sure the selected account type matches the actual account
      if (data.user.role !== accountType) {
        throw new Error(
          `This is a ${data.user.role} account. Please select ${data.user.role} login.`
        );
      }

      // Remember email separately for each account type
      const emailKey = `oncoCare_${accountType}_email`;

      if (rememberEmail) {
        localStorage.setItem(emailKey, email.trim().toLowerCase());
      } else {
        localStorage.removeItem(emailKey);
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "admin") {
  navigate("/admin-dashboard");
} else if (data.user.role === "pharmacy") {
  navigate("/pharmacy-dashboard");
} else {
  navigate("/patient-dashboard");
}
    } catch (error) {
      console.error("Login error:", error);
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome Back</h1>
        <p>Login to OncoCare Access</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="accountType">Login as</label>

          <select
            id="accountType"
            value={accountType}
            onChange={(e) => {
              setAccountType(e.target.value);
              setPassword("");
              setMessage("");
            }}
          >
            <option value="patient">Patient</option>
            <option value="pharmacy">Pharmacy</option>
            <option value="admin">Admin</option>
          </select>

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />

          <div
            style={{
              position: "relative",
              width: "100%",
            }}
          >
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              style={{
                width: "100%",
                paddingRight: "50px",
                boxSizing: "border-box",
              }}
            />

         
<button
  type="button"
  onClick={() => setShowPassword(!showPassword)}
  aria-label={showPassword ? "Hide password" : "Show password"}
  title={showPassword ? "Hide password" : "Show password"}
  style={{
    position: "absolute",
    right: "10px",
    top: "50%",
    transform: "translateY(-50%)",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    padding: "5px",
    color: "#64748b",
    display: "flex",
    alignItems: "center",
  }}
>
  {showPassword ? (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 4.5 10 7-0.4 1-1.2 2.2-2.4 3.4" />
      <path d="M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.5 5 7 10 7 1.3 0 2.5-.3 3.6-.8" />
    </svg>
  ) : (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )}
</button>

          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: "12px 0",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(e) => setRememberEmail(e.target.checked)}
            />
            Remember my email
          </label>

          {message && <p className="error">{message}</p>}

          <button
            type="submit"
            className="primary auth-button"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="auth-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
