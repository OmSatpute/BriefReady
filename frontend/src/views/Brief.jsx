import React, { useState } from "react";
import { Button, CopyButton, List, Header } from "../components/common";
import { briefText, openQuestions } from "../lib/model";
import { useDraft } from "../lib/drafts";

export default function Brief({ project, mutate, busy, api, path }) {
  const [edit, setEdit, clearEdit] = useDraft(project.id + "/brief", null);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const { brief } = project;
  async function download() {
    setExporting(true);
    setError("");
    try {
      const text = await api(path + "/export", { format: "text" });
      const url = URL.createObjectURL(
        new Blob([text], { type: "text/markdown;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = project.title.replace(/[^\p{L}\p{N}_ -]/gu, "_") + ".md";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  }
  return (
    <>
      <Header title="Project brief">
        Revision {project.revision} · {project.title}
      </Header>
      <div className="actions noPrint">
        <CopyButton value={briefText(project)}>Copy brief</CopyButton>
        <Button disabled={exporting} onClick={download}>
          Export Markdown
        </Button>
        <Button onClick={() => window.print()}>Print / save PDF</Button>
        {!edit && (
          <Button
            onClick={() =>
              setEdit({
                title: project.title,
                notes: project.notes,
                revision: project.revision,
              })
            }
          >
            Edit title and notes
          </Button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {edit && (
        <form
          className="paper noPrint"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await mutate(
                "/brief",
                { title: edit.title, notes: edit.notes },
                "PATCH",
              )
            )
              clearEdit();
          }}
        >
          <label>
            Brief title
            <input
              required
              maxLength={250}
              value={edit.title}
              onChange={(e) => setEdit({ ...edit, title: e.target.value })}
            />
          </label>
          <label>
            User notes
            <textarea
              maxLength={12000}
              value={edit.notes}
              onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
            />
          </label>
          {edit.revision !== project.revision && (
            <div className="notice">
              <p>
                Your draft began at revision {edit.revision}. Compare it with
                the current title and notes below.
              </p>
              <Button
                onClick={() => setEdit({ ...edit, revision: project.revision })}
              >
                I reviewed revision {project.revision}
              </Button>
            </div>
          )}
          <div className="actions">
            <Button
              type="submit"
              variant="primary"
              disabled={
                busy || !edit.title.trim() || edit.revision !== project.revision
              }
            >
              Save changes
            </Button>
            <Button onClick={clearEdit}>Discard edit</Button>
          </div>
        </form>
      )}
      <article className="briefDocument paper">
        <h2>{brief.title}</h2>
        <section>
          <h3>Confirmed requirements</h3>
          <List items={brief.confirmed_requirements.map((r) => r.statement)} />
        </section>
        <section>
          <h3>Unresolved decisions</h3>
          <List
            items={brief.unresolved.map((r) => r.title + " — " + r.value)}
          />
        </section>
        <section>
          <h3>Deliverables checklist</h3>
          <List items={project.checklist.map((r) => "☐ " + r.label)} />
          <CopyButton
            value={project.checklist.map((r) => "- [ ] " + r.label).join("\n")}
          >
            Copy checklist
          </CopyButton>
        </section>
        <section>
          <h3>Open client questions</h3>
          <List items={openQuestions(project).map((q) => q.question)} />
          <CopyButton
            value={openQuestions(project)
              .map((q) => q.question)
              .join("\n")}
          >
            Copy questions
          </CopyButton>
        </section>
        <section>
          <h3>User notes</h3>
          <small>Manually entered · Separate from confirmed scope</small>
          <p>{brief.user_notes || "No notes recorded."}</p>
        </section>
      </article>
    </>
  );
}
