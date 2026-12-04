import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const root = fileURLToPath(new URL("../", import.meta.url));
const literal = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;
export function getUnboundColors(value) {
    return [...value.matchAll(literal)].filter((match) => {
        const stack = [];
        for (const token of value.slice(0, match.index).matchAll(/([a-z-]+)\(|\)/gi)) {
            if (token[1]) stack.push(token[1]); else stack.pop();
        }
        return !stack.includes("var");
    }).map((match) => match[0]);
}
async function files(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    return (await Promise.all(entries.map((entry) => entry.isDirectory() ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}
export async function collectThemeLiterals() {
    const rows = [];
    for (const filename of (await files(path.join(root, "src"))).filter((name) => name.endsWith(".css"))) {
        const file = path.relative(root, filename).replaceAll("\\", "/");
        const ast = postcss.parse(await readFile(filename, "utf8"));
        ast.walkDecls((decl) => {
            if (!getUnboundColors(decl.value).length) return;
            const selector = decl.parent.selector || `@${decl.parent.name} ${decl.parent.params || ""}`;
            // Literal palette definitions are the source of truth, never an unthemed surface.
            if (decl.prop.startsWith("--") && ((file === "src/styles/themes.css" && (selector.includes("[data-theme") || selector.includes(":root"))) || (file === "src/index.css" && selector === ":root"))) return;
            rows.push({ file, selector, property: decl.prop, value: decl.value });
        });
    }
    return rows;
}
export async function auditThemeSurfaces() {
    const entries = JSON.parse(await readFile(new URL("./themeAuditAllowlist.json", import.meta.url), "utf8"));
    const rows = await collectThemeLiterals();
    const key = ({ file, selector, property, value }) => JSON.stringify([file, selector, property, value]);
    const allowed = new Map(entries.map((entry) => [key(entry), entry.reason]));
    const unreviewed = rows.filter((entry) => !allowed.get(key(entry)));
    return { reviewed: rows.length, unreviewed };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const result = await auditThemeSurfaces();
    console.log(`Theme surface audit: ${result.reviewed} exact documented exceptions; ${result.unreviewed.length} unreviewed literals.`);
    if (result.unreviewed.length) { console.error(result.unreviewed); process.exitCode = 1; }
}
