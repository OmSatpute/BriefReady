import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";

const previewFixtures = {
  name: "local-review-fixtures",
  apply: "serve",
  resolveId(id) { if (id === "virtual:review-fixtures") return "\0" + id },
  load(id) {
    if (id !== "\0virtual:review-fixtures") return;
    const fixtures = {};
    for (const name of ["project-created","project-analyzed","clarification-pending","clarification-approved","risk-resolved","baseline-approved","versions","sample-request","export-example"]) {
      const markdown = name === "export-example";
      const file = new URL("../docs/fixtures/" + name + (markdown ? ".md" : ".json"), import.meta.url);
      const raw = readFileSync(file, "utf8");
      fixtures[name] = markdown ? raw : JSON.parse(raw);
    }
    return "export default " + JSON.stringify(fixtures);
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), previewFixtures],
  server: { port: 5173, strictPort: true },
});
