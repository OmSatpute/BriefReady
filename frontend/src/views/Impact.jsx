import React, { useMemo, useState } from "react";
import { ReactFlow, Background, Controls, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Header } from "../components/common";
import { label } from "../lib/model";
export default function Impact({ project }) {
  const [selected, setSelected] = useState(0);
  const [summary,setSummary] = useState(false);
  const rows = project.impact_map;
  const { nodes, edges } = useMemo(() => {
    const nodes = [],
      edges = [],
      requirements = new Map(),
      areas = new Map();
    rows.forEach((r, i) => {
      if (!requirements.has(r.requirement_id)) {
        const id = "requirement-" + r.requirement_id;
        nodes.push({
          id,
          type: "input",
          sourcePosition: Position.Right,
          position: { x: 0, y: requirements.size * 110 },
          data: {
            label:
              project.requirements.find((x) => x.id === r.requirement_id)
                ?.title || r.requirement_id,
          },
        });
        requirements.set(r.requirement_id, id);
      }
      if (!areas.has(r.affected_area)) {
        const id = "area-" + areas.size;
        nodes.push({
          id,
          type: "output",
          targetPosition: Position.Left,
          position: { x: 300, y: areas.size * 110 },
          data: { label: r.affected_area },
        });
        areas.set(r.affected_area, id);
      }
      edges.push({
        id: String(i),
        source: requirements.get(r.requirement_id),
        target: areas.get(r.affected_area),
        label: "Inferred",
      });
    });
    return { nodes, edges };
  }, [project, rows]);
  const row = rows[selected];
  return (
    <>
      <Header title="Decision impact map">
        Explore inferred relationships between requirements and affected areas.
      </Header>
      {rows.length ? (
        <>
          <div className="reviewTabs"><button aria-pressed={!summary} onClick={()=>setSummary(false)}>Dependency view</button><button aria-pressed={summary} onClick={()=>setSummary(true)}>Impact summary</button></div>
          <div className="mapLayout">{summary ? <div className="impactSummary">{rows.map((r,i)=><button key={i} onClick={()=>setSelected(i)}>{project.requirements.find(q=>q.id===r.requirement_id)?.title} → {r.affected_area}</button>)}</div> : <div className="graph">
            <ReactFlow
              nodes={nodes.map(n=>({...n,className:edges[selected]?.target===n.id || edges[selected]?.source===n.id ? "mappedNode" : ""}))}
              edges={edges}
              fitView
              nodesDraggable={false}
              nodesConnectable={false}
              onEdgeClick={(_, edge) => setSelected(Number(edge.id))}
              onNodeClick={(_, node) => {
                const edge = edges.find(
                  (e) => e.source === node.id || e.target === node.id,
                );
                if (edge) setSelected(Number(edge.id));
              }}
            >
              <Background />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>}<div className="mapDetail"><h2>Requirement details</h2>
          <label>
            Inspect relationship
            <select
              value={selected}
              onChange={(e) => setSelected(Number(e.target.value))}
            >
              {rows.map((r, i) => (
                <option key={i} value={i}>
                  {
                    project.requirements.find((x) => x.id === r.requirement_id)
                      ?.title
                  }{" "}
                  → {r.affected_area}
                </option>
              ))}
            </select>
          </label>
          {row && (
            <section className="paper">
              <div className="meta">
                Inferred relationship · Requirement{" "}
                {label(row.requirement_status)}
              </div>
              <h2>{row.affected_area}</h2>
              <p>{row.explanation}</p>
            </section>
          )}</div></div>
        </>
      ) : (
        <p>No inferred relationships recorded.</p>
      )}
    </>
  );
}
