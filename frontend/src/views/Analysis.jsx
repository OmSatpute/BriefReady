import React, { useState } from "react";
import { ArrowUpRight, Quote, CheckCircle2, CircleHelp, CircleDashed } from "lucide-react";
import { evidenceParts, label, score } from "../lib/model";
import { Button, Header, List } from "../components/common";

export function Analysis({ project, mutate, busy, go }) {
  const [selected, select] = useState(null);
  const [filter, setFilter] = useState("all");
  const visible = project.requirements.filter(
    (r) => filter === "all" || r.status === filter,
  );
  const item = visible.find((r) => r.id === selected) || visible[0];
  const parts = evidenceParts(project.original_request, item);
  const answers = project.clarifications.filter(
    (c) =>
      c.status === "approved" && item?.source_clarification_ids?.includes(c.id),
  );
  return (
    <>
      <Header title="Requirement analysis">
        Select a requirement to trace it back to the client’s words.
      </Header>
      {project.validation_warnings.length > 0 && (
        <section className="notice">
          <h2>Review warnings</h2>
          <List items={project.validation_warnings} />
        </section>
      )}
      {!project.analysis_mode && (
        <div className="notice">
          <p>
            Analysis may send this request to the configured external AI
            provider. Use information you have permission to share.
          </p>
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => mutate("/analyze")}
          >
            <span>Analyze request</span>
            {busy && (
              <span className="analysisSpinner" role="status" aria-label="Analysis in progress" />
            )}
          </Button>
        </div>
      )}
      <div className="reviewTabs"><strong>Requirements</strong><button onClick={()=>go("risks")}>Risks ({project.risks.length})</button><button onClick={()=>go("clarifications")}>Clarifications ({project.questions.length})</button><button onClick={()=>go("impact")}>Decision map</button></div>
      <div className="split evidenceDesk">
        <section
          className="paper"
          aria-label="Source evidence"
          id="source"
          tabIndex="-1"
        >
          <div className="sectionLabel">
            <Quote size={17} /> Original client request
          </div>
          <blockquote>
            {parts ? (
              <>
                {parts[0]}
                <mark>{parts[1]}</mark>
                {parts[2]}
              </>
            ) : (
              project.original_request
            )}
          </blockquote>
          {item && (
            <div className="sourceNote">
              <strong>{item.title}</strong>
              {item.origin === "client_clarification" ? (
                <>
                  <p>Source · Approved client clarification</p>
                  <List
                    items={answers.map((c) => c.answer)}
                    empty="The linked answer record is unavailable."
                  />
                </>
              ) : parts ? (
                <p>Highlighted in the original request.</p>
              ) : (
                <p>
                  {item.status === "missing"
                    ? "No supporting statement in the request."
                    : "No verified source span. Review the original wording."}
                </p>
              )}
            </div>
          )}
        <h3 className="mappingTitle">Evidence mapping</h3>{project.requirements.map((r,i)=>r.evidence && <button className="mappingRow" key={r.id} onClick={()=>{setFilter("all");select(r.id)}}><small>R{i+1}</small><i>“{r.evidence}”</i></button>)}
        </section>
        <section>
          <div className="sectionBar">
            <h2>Extracted requirements ({visible.length})</h2>
            <label className="compact">
              Status
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["all", "confirmed", "unclear", "missing"].map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="reqTableHead"><span>#</span><span>Requirement</span><span>Type</span><span>Status</span></div>
          {visible.map((r) => (
            <article
              className={"entry reqRow " + (item?.id === r.id ? "selected" : "")}
              key={r.id}
            >
              <span className="reqNumber">R{project.requirements.indexOf(r)+1}</span><div className="requirementMeta"><span className="meta">{label(r.category)}</span>
                <span className={"statusText " + r.status}>{r.status === "confirmed" ? <CheckCircle2 size={14}/> : r.status === "unclear" ? <CircleHelp size={14}/> : <CircleDashed size={14}/>} {label(r.status)}</span></div>
              <h3>{r.title}</h3>
              <p>{r.statement}</p>
              {r.review_required && <strong>Human review required</strong>}
              <Button
                variant="quiet"
                onClick={() => {
                  select(r.id);
                  document.getElementById("source")?.focus();
                }}
              >
                {r.evidence ? "Inspect evidence" : "Inspect source"}{" "}
                <ArrowUpRight size={14} />
              </Button>
            </article>
          ))}
          {!visible.length && <p className="muted">No requirements to show.</p>}
          <section className="riskDigest"><h2>Identified risks ({project.risks.length})</h2>{project.risks.map(r=><button key={r.id} onClick={()=>go("risks")}><span>{r.description}</span><small>{label(r.severity)}</small></button>)}</section>
        </section>
      </div>
    </>
  );
}

export function Readiness({ project, go }) {
  const { readiness } = project;
  return (
    <>
      <Header title="Project readiness">
        How completely the client has defined the brief. Feasibility requires a
        separate assessment.
      </Header>
      <section className="readinessHero">
        <div><div className="sectionLabel">Brief completeness</div>
        <div className="bigScore">{score(readiness.score)}</div></div>
        <dl className="countList">{["confirmed","unclear","missing"].map(s=><div key={s}><dt>{label(s)}</dt><dd>{readiness.counts[s] || 0}</dd></div>)}</dl>
      </section>
      <div className="split">
        <section>
          <h2>Category breakdown</h2>
          {Object.entries(readiness.categories).map(([name, c]) => (
            <div className="metric" key={name}>
              <div>
                <strong>{label(name)}</strong>
                <span>{c.completeness}%</span>
              </div>
              <progress
                aria-label={label(name) + " completeness"}
                value={c.completeness}
                max="100"
              />
              <small>{c.weight}% weight</small>
            </div>
          ))}
        </section>
        <section className="paper">
          <h2>Critical blockers</h2>
          <List
            items={readiness.critical_blockers.map(
              (id) => project.risks.find((r) => r.id === id)?.description || id,
            )}
            empty={
              project.analysis_mode
                ? "No unresolved critical blockers."
                : "Available after analysis."
            }
          />
          {!!readiness.critical_blockers.length && (
            <Button onClick={() => go("risks")}>Review risks</Button>
          )}
        </section>
      </div>
    </>
  );
}
