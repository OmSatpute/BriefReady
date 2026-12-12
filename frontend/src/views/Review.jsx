import React, { useState } from "react";
import { Button, CopyButton, Header, List } from "../components/common";
import { label, openQuestions } from "../lib/model";
import { useDraft } from "../lib/drafts";

function Risk({ risk, project, mutate, busy }) {
  const [note, setNote, clear] = useDraft(project.id + "/risk/" + risk.id);
  const linked = project.requirements.filter((r) =>
    risk.requirement_ids.includes(r.id),
  );
  const eligible =
    linked.length === risk.requirement_ids.length &&
    linked.every((r) => r.status === "confirmed");
  return (
    <article className="entry">
      <div className="meta">
        {label(risk.severity)} · {label(risk.type)} · {label(risk.status)}
      </div>
      <h3>{risk.description}</h3>
      <List items={linked.map((r) => r.title + " · " + label(r.status))} />
      {risk.resolution_note && <p>Review note · {risk.resolution_note}</p>}
      {risk.status !== "resolved" &&
        (eligible ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await mutate("/risks/resolve", {
                  risk_id: risk.id,
                  resolution_note: note,
                })
              )
                clear();
            }}
          >
            <label>
              Resolution note
              <textarea
                required
                maxLength={4000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <Button type="submit" disabled={busy || !note.trim()}>
              Resolve after review
            </Button>
          </form>
        ) : (
          <p>Confirm the linked requirements before resolving this risk.</p>
        ))}
    </article>
  );
}
export function Risks(props) {
  return (
    <>
      <Header title="Risk review">
        Review potential conflicts and blockers against their linked
        requirements.
      </Header>
      {props.project.risks.map((r) => (
        <Risk key={r.id} {...props} risk={r} />
      ))}
      {!props.project.risks.length && <p>No risks recorded.</p>}
    </>
  );
}
function Answer({ record, mutate, busy }) {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div className="answer">
      <div className="meta">{label(record.status)} answer</div>
      <p>{record.answer}</p>
      {record.status === "pending" && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            I confirm this answer came from the client.
          </label>
          <div className="actions">
            <Button
              disabled={!confirmed || busy}
              onClick={() =>
                mutate("/clarifications/approve", {
                  clarification_id: record.id,
                  client_confirmed: true,
                })
              }
            >
              Approve answer
            </Button>
            <Button
              disabled={busy}
              onClick={() =>
                mutate(
                  "/clarifications/" +
                    encodeURIComponent(record.id) +
                    "/withdraw",
                )
              }
            >
              Withdraw answer
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
function Question({ q, project, mutate, busy }) {
  const [answer, setAnswer, clear] = useDraft(project.id + "/answer/" + q.id);
  return (
    <article className="entry">
      <div className="meta">
        {label(q.priority)} priority · {label(q.status)} ·{" "}
        {project.requirements.find((r) => r.id === q.requirement_id)?.title}
      </div>
      <h3>{q.question}</h3>
      {project.clarifications
        .filter((c) => c.question_id === q.id)
        .map((c) => (
          <Answer key={c.id} record={c} mutate={mutate} busy={busy} />
        ))}
      {q.status === "open" && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await mutate("/clarifications", { question_id: q.id, answer }))
              clear();
          }}
        >
          <label>
            Client answer
            <textarea
              required
              value={answer}
              maxLength={4000}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </label>
          <Button type="submit" disabled={busy || !answer.trim()}>
            Record pending answer
          </Button>
        </form>
      )}
    </article>
  );
}
export function Clarifications(props) {
  const order = ["critical", "high", "medium", "low"];
  const questions = [...props.project.questions].sort(
    (a, b) => order.indexOf(a.priority) - order.indexOf(b.priority),
  );
  return (
    <>
      <Header title="Clarifications">
        Record what the client said. Approve each answer when you can confirm
        its source.
      </Header>
      <CopyButton
        value={openQuestions(props.project)
          .map((q) => q.question)
          .join("\n")}
      >
        Copy open questions
      </CopyButton>
      {questions.map((q) => (
        <Question key={q.id} q={q} {...props} />
      ))}
      {!questions.length && <p>No questions recorded.</p>}
    </>
  );
}
