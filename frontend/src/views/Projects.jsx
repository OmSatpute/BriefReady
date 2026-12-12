import React, { useState } from "react";
import { ArrowUpRight, Plus, Trash2, FileText } from "lucide-react";
import { Button, Header, ReadStatus, useRead } from "../components/common";
import { score } from "../lib/model";
import { useDraft, useDrafts } from "../lib/drafts";
import { projectPath } from "../lib/api";

export function Projects({ api, go, change, run, busy }) {
  const result = useRead(api, "/projects", change);
  const [search,setSearch] = useState("");
  const filtered = result.data?.filter(p=>p.title.toLowerCase().includes(search.toLowerCase().trim()));
  const [deleting, setDeleting] = useState(null);
  const { clear } = useDrafts();
  return (
    <>
      <section className="projectsHero"><div><small className="workspaceLabel">Project workspace</small><h1>Turn client requests into<br/>clear, actionable briefs.</h1><p>Analyse requirements, resolve ambiguities, and generate project-ready briefs in one workspace.</p>
        <Button variant="primary" onClick={() => go("new")}>
          <Plus size={16} />
          New project
        </Button></div><div className="folio" aria-hidden="true"><div className="folioSheet"><i>Project Brief</i><b/><b/><span>☑ ─────</span><span>☑ ────</span></div></div></section>
      <div className="sectionBar"><h2>Saved projects</h2><input className="projectSearch" aria-label="Search projects" placeholder="Search projects" value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <div className="indexHead"><span>Project</span><span>Last updated</span><span>Readiness</span></div>
      <ReadStatus result={result} />
      {result.data?.length === 0 && (
        <div className="empty">
          <FileText size={28} />
          <h3>Your workspace is ready.</h3>
          <p>Start with a title and the client’s original request.</p>
        </div>
      )}
      {filtered?.length === 0 && !!result.data?.length && <p>No projects match your search.</p>}
      {filtered?.map((p) => (
        <article key={p.id} className="projectRow">
          <div className="documentIcon" aria-hidden="true"><FileText size={25} strokeWidth={1.4}/></div>
          <div className="projectName">
            <div className="meta">
              Revision {p.revision}
            </div>
            <button
              className="projectTitle"
              onClick={() => go("p/" + encodeURIComponent(p.id) + "/analysis")}
            >
              {p.title} <ArrowUpRight size={17} />
            </button>
          </div>
          <time className="projectDate">{new Date(p.updated_at).toLocaleDateString()}</time><div className="projectScore"><small>Brief readiness</small><strong>{score(p.readiness)}</strong>
            {p.readiness != null && <progress aria-label="Brief readiness" value={p.readiness} max="100"/>}</div>
          <Button
            variant="quiet"
            disabled={busy}
            aria-label={"Delete " + p.title}
            onClick={() => setDeleting(p.id)}
          >
            <Trash2 size={17} />
          </Button>
          {deleting === p.id && (
            <div className="notice full">
              <h3>Delete {p.title}?</h3>
              <p>
                This permanently deletes the project, its snapshots and
                associated local drafts.
              </p>
              <div className="actions">
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await api(projectPath(p.id), { method: "DELETE" });
                      clear(p.id + "/");
                      setDeleting(null);
                      result.retry();
                    })
                  }
                >
                  Delete project permanently
                </Button>
                <Button onClick={() => setDeleting(null)}>Cancel</Button>
              </div>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
export function NewProject({ api, go, run, busy }) {
  const [form, setForm, clear] = useDraft("new-project", {
    title: "",
    request: "",
  });
  const [sampleLabel, setSampleLabel] = useState("");
  const length = [...form.request].length;
  return (
    <>
      <Header title="New project">
        Start with the client’s words. The original request stays available
        throughout review.
      </Header>
      <form
        className="paper compose"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const p = await api("/projects", {
              method: "POST",
              body: { title: form.title, request: form.request },
            });
            clear();
            go("p/" + encodeURIComponent(p.id) + "/analysis");
          });
        }}
      >
        <label>
          Project title
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>
        <label>
          Original client request
          <textarea
            required
            rows="8"
            value={form.request}
            onChange={(e) => {
              setForm({ ...form, request: e.target.value });
              setSampleLabel("");
            }}
          />
        </label>
        <div className="sectionBar">
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (
                  form.request &&
                  !window.confirm(
                    "Replace this draft request with the synthetic sample?",
                  )
                )
                  return;
                const sample = await api("/sample");
                setForm({ ...form, request: sample.request });
                setSampleLabel(sample.description);
              })
            }
          >
            Use synthetic sample
          </Button>
          <small>{length.toLocaleString()} / 20,000</small>
        </div>
        {sampleLabel && <p role="status">{sampleLabel}</p>}
        <p className="muted">
          Creating the project saves this request to your workspace. You choose
          when to send it for analysis.
        </p>
        <Button
          variant="primary"
          type="submit"
          disabled={
            busy ||
            !form.title.trim() ||
            !form.request.trim() ||
            [...form.title].length > 250 ||
            length > 20000
          }
        >
          Create project
        </Button>
      </form>
    </>
  );
}
