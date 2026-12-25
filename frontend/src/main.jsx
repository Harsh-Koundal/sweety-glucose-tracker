import Reports from "./Reports";
import Dashboard from "./Dashboard";
import { createRoot } from "react-dom/client";
import { useState, useEffect, createContext, useContext } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  NavLink,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import { Droplets, LogOut, Activity } from "lucide-react";
import { toast, Toaster } from "sonner";
import { api, message } from "./api";
import "./style.css";
const Session = createContext();
function Access({ signup }) {
  const { setUser } = useContext(Session);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();
  async function submit({ name, email, password }) {
    try {
      if (signup) await api.post("/auth/register", { name, email, password });
      setUser((await api.post("/auth/login", { email, password })).data.data);
    } catch (e) {
      setError("root", { message: message(e) });
    }
  }
  return (
    <section className="access panel">
      <aside>
        <Activity size={54} />
        <h1>Your glucose diary</h1>
        <p>Log four daily readings and follow your trends over time.</p>
      </aside>
      <form onSubmit={handleSubmit(submit)} noValidate>
        <h2>{signup ? "Create account" : "Welcome back"}</h2>
        {signup && (
          <label>
            Full name
            <input
              autoComplete="name"
              {...register("name", {
                validate: (v) =>
                  (!!v.trim() && v.length <= 80) ||
                  "Enter your name (up to 80 characters).",
              })}
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            {...register("email", {
              validate: (v) =>
                /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim()) ||
                "Enter a valid email.",
            })}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            {...register("password", {
              validate: (v) =>
                (v.length >= 8 && new TextEncoder().encode(v).length <= 72) ||
                "Use at least 8 characters and up to 72 bytes.",
            })}
          />
        </label>
        {Object.values(errors).map((e) => (
          <p role="alert" key={e.message}>
            {e.message}
          </p>
        ))}
        <button disabled={isSubmitting}>
          {signup ? "Create account" : "Sign in"}
        </button>
        <Link to={signup ? "/login" : "/register"}>
          {signup
            ? "Already registered? Sign in"
            : "New to Sweety? Create account"}
        </Link>
      </form>
    </section>
  );
}
function App() {
  const [user, setUser] = useState();
  useEffect(() => {
    const id = api.interceptors.response.use(
      (r) => r,
      (e) => {
        if (e.response?.status === 401) setUser(null);
        return Promise.reject(e);
      },
    );
    api
      .get("/auth/me")
      .then((r) => setUser(r.data.data))
      .catch((e) => {
        if (e.response?.status !== 401) toast.error(message(e));
        setUser(null);
      });
    return () => api.interceptors.response.eject(id);
  }, []);
  async function logout() {
    try {
      await api.post("/auth/logout");
toast.dismiss();
      setUser(null);
    } catch (e) {
      toast.error(message(e));
    }
  }
  return (
    <Session.Provider value={{ user, setUser }}>
      <Toaster />
      <header>
        <nav>
          <div className="brand">
            <Droplets size={36} />
            <div>
              Sweety<small>Blood Glucose Tracker</small>
            </div>
          </div>
          {user && (
            <>
              <NavLink to="/">Dashboard</NavLink>
              <NavLink to="/reports">Reports</NavLink>
              <button className="quiet" onClick={logout}>
                <LogOut /> Log out
              </button>
            </>
          )}
        </nav>
      </header>
      <main>
        {user === undefined ? (
          "Loading…"
        ) : (
          <Routes>
            {user ? (
              <>
                <Route
                  path="/reports"
                  element={<Reports today={user.today} />}
                />
                <Route path="/" element={<Dashboard user={user} />} />
                <Route path="*" element={<Navigate replace to="/" />} />
              </>
            ) : (
              <>
                <Route
                  path="/register"
                  element={<Access key="register" signup />}
                />
                <Route path="*" element={<Access key="login" />} />
              </>
            )}
          </Routes>
        )}
      </main>
      <footer>
        Sweety is for glucose tracking and does not provide medical advice.
      </footer>
    </Session.Provider>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
