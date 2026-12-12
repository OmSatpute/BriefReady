import React, { useState } from "react";
import {
  Button,
  Header,
  List,
  ReadStatus,
  useRead,
} from "../components/common";
import { snapshotChanges } from "../lib/model";
import { useDraft } from "../lib/drafts";

function Versions({ api, path, project }) {
  const history = useRead(api, path + "/versions", project.revision);
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const versions = history.data || [];
  const from =
    left || String(versions[1]?.revision ?? versions[0]?.revision ?? "");
  const to = right || String(versions[0]?.revision ?? "");
  const a = useRead(api, from && path + "/versions/" + from);
  const b = useRead(api, to && path + "/versions/" + to);
  return (
    <section>
      <h2>Compare revisions</h2>
      <ReadStatus result={history} />
      {versions.length > 0 && (
        <>
          <div className="split selects">
            {[
              ["Earlier snapshot", from, setLeft],
              ["Later snapshot", to, setRight],
            ].map(([title, value, change]) => (
              <label key={title}>
                {title}
                <select value={value} onChange={(e) => change(e.target.value)}>
                  {versions.map((v) => (
                    <option key={v.revision} value={v.revision}>
                      Revision {v.revision} ·{" "}
                      {new Date(v.updated_at).toLocaleString()}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <ReadStatus result={a} />
          <ReadStatus result={b} />
          {a.data && b.data && (
            <List
              empty="No differences in the displayed fields."
              items={snapshotChanges(a.data, b.data).map((c) => (
                <>
                  <strong>{c.field}</strong>
                  <p>Earlier · {c.before || "Empty"}</p>
                  <p>Later · {c.after || "Empty"}</p>
                </>
              ))}
            />
          )}
        </>
      )}
    </section>
  );
}
export default function History({ project, api, path, mutate, busy }) {
  const [proposed, setProposed] = useDraft(project.id + "/proposal");
  const [mode, setMode] = useState("current");
  const [query, setQuery] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const comparison = useRead(
    api,
    query && path + "/scope-check",
    project.revision,
    query && { method: "POST", body: query },
  );
  const statements = proposed
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const valid =
    statements.length <= 100 &&
    statements.every((s) => Array.from(s).length <= 4000);
  return (
    <>
      <Header title="Version history">
        Compare saved decisions and review proposed changes against an approved
        scope.
      </Header>
      <section className="paper">
        <h2>Scope baseline</h2>
        {project.baseline ? (
          <>
            <p>Approved at revision {project.baseline.revision}</p>
            <List items={project.baseline.scope} />
          </>
        ) : (
          <p>No baseline approved.</p>
        )}
        <Button
          disabled={busy || !project.brief.confirmed_requirements.length}
          onClick={() => setConfirm(true)}
        >
          Review baseline approval
        </Button>
        {confirm && (
          <div className="notice">
            <h3>Approve this confirmed scope?</h3>
            <List
              items={project.brief.confirmed_requirements.map(
                (r) => r.statement,
              )}
            />
            <div className="actions">
              <Button
                variant="primary"
                disabled={busy}
                onClick={async () => {
                  if (await mutate("/baseline")) setConfirm(false);
                }}
              >
                Approve baseline
              </Button>
              <Button onClick={() => setConfirm(false)}>Cancel</Button>
            </div>
          </div>
        )}
        {project.baseline && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(mode === "current" ? {} : { proposed: statements });
            }}
          >
            <label>
              Compare with
              <select
                value={mode}
                onChange={(e) => {
                  setMode(e.target.value);
                  setQuery(null);
                }}
              >
                <option value="current">Current scope</option>
                <option value="proposed">Proposed scope</option>
              </select>
            </label>
            {mode === "proposed" && (
              <label>
                Proposed statements, one per line
                <textarea
                  value={proposed}
                  onChange={(e) => {
                    setProposed(e.target.value);
                    setQuery(null);
                  }}
                />
                An empty list proposes removing all baseline statements.
              </label>
            )}
            <Button type="submit" disabled={mode === "proposed" && !valid}>
              Compare scope
            </Button>
          </form>
        )}
        {query && (
          <>
            <ReadStatus result={comparison} />
            {comparison.data && (
              <div>
                <p>{comparison.data.method}</p>
                <h3>Added</h3>
                <List items={comparison.data.added} />
                <h3>Removed</h3>
                <List items={comparison.data.removed} />
              </div>
            )}
          </>
        )}
      </section>
      <Versions api={api} path={path} project={project} />
    </>
  );
}
