// Pagefind indexes the prerendered HTML after `next build`.
//
// Locally that HTML lives in `.next/server/app`, and the index is written to
// `public/_pagefind` so `next start` can serve it. On Vercel, the deployment
// adapter's onBuildComplete step runs during `next build` and moves the
// prerendered HTML into `.vercel/output/static` before this postbuild runs,
// so `.next/server/app` no longer contains any HTML and Pagefind fails with
// "Found 0 files matching **/*.{html}". In that case index the Vercel output
// directory and write the index next to the HTML so it is deployed as
// `/_pagefind/*`.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const candidates = [
  {
    site: ".vercel/output/static",
    outputPath: ".vercel/output/static/_pagefind",
  },
  { site: ".next/server/app", outputPath: "public/_pagefind" },
];

function hasHtml(dir) {
  if (!existsSync(dir)) return false;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "_pagefind") continue;
    if (entry.isDirectory() && hasHtml(path.join(dir, entry.name))) {
      return true;
    }
    if (entry.isFile() && entry.name.endsWith(".html")) return true;
  }
  return false;
}

const target = candidates.find(({ site }) => hasHtml(site));
if (!target) {
  // On Vercel the adapter has already moved the HTML and scripts/build.mjs
  // indexed it into public/_pagefind before the adapter build.
  if (existsSync("public/_pagefind/pagefind.js")) {
    console.log("postbuild: Pagefind index already built; skipping");
    process.exit(0);
  }
  console.error(
    "postbuild: no prerendered HTML found in .vercel/output/static or .next/server/app; cannot build the Pagefind index.",
  );
  process.exit(1);
}

console.log(
  `postbuild: indexing ${target.site} into ${target.outputPath} with Pagefind`,
);
const result = spawnSync(
  "pagefind",
  ["--site", target.site, "--output-path", target.outputPath],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
