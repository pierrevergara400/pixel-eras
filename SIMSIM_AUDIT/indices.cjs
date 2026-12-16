"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const linked = (file, line) => `[${file}:${line}](../${file}#L${line})`;
const html = read("index.html").split(/\r?\n/);
const modules = html.flatMap((line, i) => {
  const match = /<script src="([^"]+)"/.exec(line);
  return match ? [{ file: match[1], indexLine: i + 1, lines: read(match[1]).split(/\r?\n/) }] : [];
});
const prototypeHooks = new Map();
const probabilities = [];
const cadence = [];
const coverage = ["# Cobertura por módulo", "", "Orden de carga real. Los puntos de entrada son un índice estático. La ejecución usa 62 de estos 65 scripts con las exclusiones documentadas en el informe de pruebas.", "",
  "| # | Script | Líneas | Puntos de entrada o efectos visibles para otros módulos |", "|---:|---|---:|---|"];
for (const [i, module] of modules.entries()) {
  const { file, indexLine, lines } = module;
  const found = [];
  let context = "";
  for (const [index, line] of lines.entries()) {
    const num = index + 1;
    const m = /^\s*(?:(P|U|R|PX(?:\.Sim\.prototype)?)\.(\w+)\s*=\s*(?:function\*?\b|\()|(?:async )?function\*?\s+(\w+)\(| {0}(\w+)\([^;]*\) \{)/.exec(line);
    const base = file.endsWith("/sim.js") && /^ {4}(\w+)\(/.exec(line);
    if (m && !line.trim().startsWith("if") || base) {
      context = base ? base[1] : m[2] || m[3] || m[4];
      if (base || m[1] || found.length < 3) found.push(`[${context}](../${file}#L${num})`);
      if (base || m?.[1] === "P" || m?.[1] === "PX.Sim.prototype") {
        const list = prototypeHooks.get(context) || [];
        list.push(linked(file, num));
        prototypeHooks.set(context, list);
      }
    }
    if (/\b(?:chance|weighted|range|next|int|hash2)\s*\(/.test(line) && !/^\s*\/\//.test(line)) {
      const types = [...new Set([...line.matchAll(/\b(chance|weighted|range|next|int|hash2)\s*\(/g)].map(match => match[1]))];
      probabilities.push([file, num, context, types.join(","), line.trim()].join("\t"));
    }
    if (/\b(?:this\.year|year|y)\s*%\s*\d+/.test(line) && !/^\s*\/\//.test(line)) {
      cadence.push([file, num, context, line.trim()].join("\t"));
    }
  }
  coverage.push(`| ${i + 1} | ${linked(file, 1)} · [carga](../index.html#L${indexLine}) | ${lines.length - 1} | ${found.slice(0, 12).join(", ")}${found.length > 12 ? "…" : ""} |`);
}
coverage.push("", "## Métodos redefinidos", "", "Cada fila sigue el orden de carga. La llamada a la implementación anterior puede ser previa, posterior, condicional o inexistente. El orden de carga por sí solo no determina el orden de los efectos.", "");
for (const [method, refs] of [...prototypeHooks].sort(([a], [b]) => a.localeCompare(b))) {
  if (refs.length > 1) coverage.push(`- \`${method}\` · ${refs.join(" → ")}`);
}
const write = (file, value) => fs.writeFileSync(path.join(__dirname, file), value.join("\n") + "\n");
write("06-cobertura.md", coverage);
write("cadencias.tsv", ["archivo\tlínea\tcontexto local\texpresión", ...cadence]);
write("azar.tsv", ["archivo\tlínea\tcontexto local\toperación\texpresión", ...probabilities]);
console.log({ modules: modules.length, probabilityLines: probabilities.length, cadenceLines: cadence.length });
