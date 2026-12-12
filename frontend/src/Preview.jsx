import React, { useMemo, useState } from "react";
import fixtures from "virtual:review-fixtures";

const stages = ["project-created","project-analyzed","clarification-pending","clarification-approved","risk-resolved","baseline-approved"];
export default function Preview({ Workspace, DraftProvider }) {
  const [stage, setStage] = useState(2);
  const project = fixtures[stages[stage]];
  const api = useMemo(() => async (path, options = {}) => {
    if (options.method && options.method !== "GET") throw new Error("This local preview uses saved examples. Choose a sample stage above to review a different outcome.");
    if (path === "/health") return {status:"ok", ai_mode:"preview"};
    if (path === "/sample") return fixtures["sample-request"];
    if (path === "/projects") return [{...project, readiness:project.readiness.score}];
    if (path.endsWith("/versions")) return fixtures.versions.filter(v => v.revision <= stage);
    if (path.includes("/versions/")) return fixtures[stages[Number(path.split("/").pop())]];
    if (path.endsWith("/export")) {
      if(stage !== 5) throw new Error("Select the baseline-approved stage to download the supplied sample export.");
      return fixtures["export-example"];
    }
    if (path === "/projects/" + project.id) return project;
    throw new Error("This screen requires a supported sample project.");
  }, [project,stage]);
  return <><div className="previewBar"><strong>Offline preview</strong><label>Synthetic sample stage
    <select value={stage} onChange={e=>setStage(Number(e.target.value))}>{stages.map((s,i)=><option value={i} key={s}>{["Before analysis","Analyzed request","Pending answer","Approved answer","Resolved risk","Approved baseline"][i]}</option>)}</select></label>
    </div>
    <DraftProvider storageKey="briefready.preview.drafts"><Workspace key={stage} api={api} disconnect={()=>location.assign(location.pathname)}/></DraftProvider></>;
}
