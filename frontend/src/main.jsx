import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  FolderOpen,
  Sun,
  Moon,
  LogOut,
  FileText,
  ScanLine,
  ClipboardList,
  Network,
  History as HistoryIcon,
  Gauge,
  MessageSquare,
  TriangleAlert,
} from "lucide-react";
import { Button, Header, ReadStatus, useRead } from "./components/common";
import { client, projectPath } from "./lib/api";
import { DraftProvider, useDrafts, workspaceKey } from "./lib/drafts";
import { Analysis, Readiness } from "./views/Analysis";
import { Clarifications, Risks } from "./views/Review";
import { Projects, NewProject } from "./views/Projects";
import Brief from "./views/Brief";
import History from "./views/History";
import "./styles.css";
const Impact = lazy(() => import("./views/Impact"));
const base =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
const sessionStorageKey = "briefready.session." + base;
const sections = [
  ["analysis", "Requirement analysis", ScanLine, Analysis],
  ["readiness", "Readiness", Gauge, Readiness],
  ["risks", "Risk review", TriangleAlert, Risks],
  ["clarifications", "Clarifications", MessageSquare, Clarifications],
  ["impact", "Decision impact map", Network, Impact],
  ["brief", "Project brief", ClipboardList, Brief],
  ["history", "Version history", HistoryIcon, History],
];
const currentRoute = () => location.hash.slice(1) || "projects";
const navigate = (route) => {
  location.hash = route;
};

function Connection({ connect }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main id="main" tabIndex="-1" className="welcome">
      <div className="welcomeLead">
        <span className="sectionLabel">
          <BookOpen size={18} /> Project workspace
        </span>
        <h1>
          From request
          <br />
          to project brief.
        </h1>
        <p>
          Review the client’s words, resolve open questions and see what’s ready
          to build.
        </p>
        {import.meta.env.DEV && <a className="sampleLink" href="?preview#projects">Explore the offline sample <span aria-hidden="true">↗</span></a>}
      </div>
      <form
        className="paper connect"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await connect(mode, { email, password });
          } catch (err) {
            setError(err.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2>{mode === "register" ? "Create an account" : "Sign in"}</h2>
        <>
          <label>Email<input type="email" autoComplete="username" value={email} required
            onChange={e => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" autoComplete={mode === "register" ? "new-password" : "current-password"}
            minLength={8} maxLength={256} value={password} required onChange={e => setPassword(e.target.value)} /></label>
          {mode === "register" && <p className="muted">Use at least 8 characters.</p>}
        </>
        {error && (
          <div role="alert" className="notice">
            {error}
          </div>
        )}
        <div className="actions">
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? "Opening…" : mode === "register" ? "Create account" : "Sign in"}
          </Button>
          <Button type="button" disabled={busy} onClick={() => {
            setMode(mode === "register" ? "login" : "register");
            setPassword("");
            setError("");
          }}>{mode === "register" ? "Sign in to an account" : "Create an account"}</Button>
        </div>
      </form>
    </main>
  );
}

function Project({ api, id, section, run, busy, go, announce }) {
  const path = projectPath(id);
  const initial = useRead(api, path);
  const [updated, setUpdated] = useState(null);
  const [conflict, setConflict] = useState(null);
  const project = updated || initial.data;
  async function reloadConflict() {
    setConflict("loading");
    try {
      setUpdated(await api(path));
      setConflict("review");
    } catch (e) {
      setConflict("failed");
      throw e;
    }
  }
  async function mutate(suffix, body = {}, method = "POST") {
    if (conflict || !project) return false;
    return run(async () => {
      try {
        const next = await api(path + suffix, {
          method,
          body: { ...body, expected_revision: project.revision },
        });
        setUpdated(next);
        announce("Saved revision " + next.revision + ".");
      } catch (e) {
        if (e.status === 409) {
          await reloadConflict();
          throw new Error(
            "The server returned a conflict. Review the reloaded project.",
          );
        }
        throw e;
      }
    });
  }
  if (!project)
    return (
      <>
        <Header title="Project" />
        <ReadStatus result={initial} />
      </>
    );
  const View = sections.find((s) => s[0] === section)?.[3] || Analysis;
  return (
    <>
      <div className="projectMeta">
        <FileText size={15} />
        {project.title}
        <span>Revision {project.revision}</span>
        {project.analysis_mode === "demo" && <span>Synthetic demo</span>}
      </div>
      {conflict && (
        <div className="notice" role="alert">
          {conflict === "review" ? (
            <>
              Latest revision {project.revision} loaded. Review the project and
              your draft before submitting again.{" "}
              <Button onClick={() => setConflict(null)}>
                I reviewed this revision
              </Button>
            </>
          ) : conflict === "failed" ? (
            <Button onClick={() => run(reloadConflict)}>
              Reload latest revision
            </Button>
          ) : (
            "Reloading latest revision…"
          )}
        </div>
      )}
      <Suspense fallback={<p role="status">Loading view…</p>}>
        <View
          project={project}
          path={path}
          api={api}
          busy={busy || !!conflict}
          mutate={mutate}
          go={(s) => go("p/" + encodeURIComponent(id) + "/" + s)}
        />
      </Suspense>
    </>
  );
}

function Workspace({ api, disconnect }) {
  const [route, setRoute] = useState(currentRoute);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [error, setError] = useState("");
  const [notice, announce] = useState("");
  const { keep, toggle, storageError } = useDrafts();
  const health = useRead(api, "/health");
  useEffect(() => {
    function change() {
      setRoute(currentRoute());
      setError("");
      announce("");
      document.getElementById("main")?.focus();
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const run = useCallback(async (fn) => {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    setError("");
    announce("");
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }, []);
  const [area, id, section = "analysis"] = route.split("/");
  const inProject = area === "p" && id;
  const go = navigate;
  return (
    <div className="shell">
      <aside>
        <nav aria-label="Workspace">
          <a
            className={"navLink " + (!inProject ? "active" : "")}
            href="#projects"
          >
            <FolderOpen size={18} />
            Projects
          </a>
          {inProject && (
            <>
              <div className="railLabel">Project review</div>
              {sections.map(([key, title, Icon]) => (
                <a
                  key={key}
                  className={"navLink " + (key === section ? "active" : "")}
                  aria-current={key === section ? "page" : undefined}
                  href={"#p/" + id + "/" + key}
                >
                  <Icon size={17} />
                  {title}
                </a>
              ))}
            </>
          )}
        </nav>
        <div className="settings">
          <label className="check">
            <input type="checkbox" checked={keep} onChange={toggle} />
            Recover drafts in this tab
          </label>
          {storageError && <small>{storageError}</small>}
          <button className="navLink" disabled={busy} onClick={() => run(disconnect)}>
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
      <main id="main" tabIndex="-1" className="workspace">
        <div className="breadcrumb">
          <a href="#projects">Workspace</a>
          <span>/</span>
          {inProject
            ? "Project review"
            : area === "new"
              ? "New project"
              : "Projects"}
        </div>
        {busy && <p role="status">Request in progress…</p>}
        {error && (
          <div role="alert" className="notice">
            {error}
          </div>
        )}
        <div role="status" className="saved">
          {notice}
        </div>
        {area === "new" ? (
          <NewProject api={api} go={go} run={run} busy={busy} />
        ) : inProject ? (
          <Project
            key={id}
            api={api}
            id={id}
            section={section}
            run={run}
            busy={busy}
            go={go}
            announce={announce}
          />
        ) : (
          <Projects api={api} go={go} run={run} busy={busy} />
        )}
        {health.data?.ai_mode === "demo" && (
          <footer>
            Backend in synthetic demo mode · Use the sample request for
            analysis.
          </footer>
        )}
        {health.error && (
          <footer>
            Backend health check unavailable.{" "}
            <Button onClick={health.retry}>Retry health check</Button>
          </footer>
        )}
      </main>
    </div>
  );
}

const Preview = import.meta.env.DEV ? lazy(() => import("./Preview")) : null;
function App() {
  const [session, setSession] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(sessionStorageKey));
      return typeof saved?.token === "string" && typeof saved?.key === "string" ? saved : null;
    } catch {
      return null;
    }
  });
  const [dark, setDark] = useState(() => {
    try {
      return (
        (localStorage.getItem("briefready.theme") ||
          (matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light")) === "dark"
      );
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem("briefready.theme", dark ? "dark" : "light");
    } catch {}
  }, [dark]);
  const clearSession = useCallback(() => {
    sessionStorage.removeItem(sessionStorageKey);
    setSession(null);
    navigate("projects");
  }, []);
  const api = useMemo(() => {
    if (!session) return null;
    const request = client(base, session.token);
    return async (...args) => {
      try {
        return await request(...args);
      } catch (error) {
        if (error.status === 401) clearSession();
        throw error;
      }
    };
  }, [session, clearSession]);
  useEffect(() => {
    if (api) api("/projects").catch(() => {});
  }, [api]);
  async function connect(mode, body) {
    const data = await client(base, "")("/auth/" + mode, { method: "POST", body });
    const next = { token: data.access_token, key: await workspaceKey(data.account_id, base) };
    sessionStorage.setItem(sessionStorageKey, JSON.stringify(next));
    setSession(next);
  }
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="mast">
        <div className="brand">
          <BookOpen aria-hidden="true" size={27} />
          BriefReady<span>Intelligence</span>
        </div>
        <Button
          variant="quiet"
          aria-label={dark ? "Use light theme" : "Use dark theme"}
          onClick={() => setDark(!dark)}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </Button>
      </header>
      {Preview && new URLSearchParams(location.search).has("preview") ? (
        <Suspense fallback={<p>Loading preview…</p>}><Preview Workspace={Workspace} DraftProvider={DraftProvider}/></Suspense>
      ) : session ? (
        <DraftProvider key={session.key} storageKey={session.key}>
          <Workspace
            api={api}
            disconnect={async () => {
              await api("/auth/logout", {method: "POST"});
              clearSession();
            }}
          />
        </DraftProvider>
      ) : (
        <Connection connect={connect} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
