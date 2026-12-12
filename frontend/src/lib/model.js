export function evidenceParts(source, requirement) {
  const span = requirement?.evidence_span;
  if (
    requirement?.origin !== "original_request" ||
    span?.offset_unit !== "unicode_code_point"
  )
    return null;
  const chars = Array.from(source);
  const { start, end } = span;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end <= start ||
    end > chars.length
  )
    return null;
  const quote = chars.slice(start, end).join("");
  return quote === requirement.evidence
    ? [chars.slice(0, start).join(""), quote, chars.slice(end).join("")]
    : null;
}

export function score(value) {
  return value == null ? "Awaiting analysis" : value + "%";
}

export const label = (value) =>
  String(value)
    .replaceAll("_", " ")
    .replace(/^./, (c) => c.toUpperCase());
export const openQuestions = (project) =>
  project.questions.filter((item) => item.status === "open");

export function briefText(project) {
  const brief = project.brief;
  return [
    brief.title,
    "Confirmed requirements",
    ...brief.confirmed_requirements.map((r) => r.statement),
    "Unresolved decisions",
    ...brief.unresolved.map((r) => r.title + " — " + r.value),
    "User notes",
    brief.user_notes || "None",
  ].join("\n");
}
export function snapshotChanges(before, after) {
  const changes = [];
  const compare = (field, a, b) => {
    if (a !== b)
      changes.push({ field, before: a ?? "None", after: b ?? "None" });
  };
  compare("Title", before.title, after.title);
  compare("User notes", before.notes, after.notes);
  compare(
    "Readiness",
    score(before.readiness.score),
    score(after.readiness.score),
  );
  compare(
    "Scope baseline",
    before.baseline?.revision,
    after.baseline?.revision,
  );
  for (const [field, describe] of [
    [
      "requirements",
      (r) =>
        [r.title, r.status, r.statement, r.origin].filter(Boolean).join(" · "),
    ],
    [
      "risks",
      (r) =>
        [r.description, r.status, r.resolution_note]
          .filter(Boolean)
          .join(" · "),
    ],
    ["clarifications", (r) => r.status + " · " + r.answer],
    ["questions", (r) => r.status + " · " + r.question],
  ]) {
    const left = new Map(
      before[field].map((item) => [item.id, describe(item)]),
    );
    const right = new Map(
      after[field].map((item) => [item.id, describe(item)]),
    );
    for (const id of new Set([...left.keys(), ...right.keys()]))
      compare(label(field), left.get(id), right.get(id));
  }
  return changes;
}
