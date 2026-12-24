// On Vercel, the deployment adapter (NEXT_ADAPTER_PATH) runs its
// onBuildComplete step during `next build` and moves the prerendered HTML
// out of `.next/server/app`, so the postbuild Pagefind indexing finds no
// HTML and the build fails. To keep search working there, first build once
// without the adapter, index that HTML into `public/_pagefind`, then build
// again with the adapter so the index is collected as a static asset.
// Locally a single build is enough; postbuild indexes it afterwards.
import { spawnSync } from "node:child_process";

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { stdio: "inherit", env });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (process.env.VERCEL && process.env.NEXT_ADAPTER_PATH) {
  console.log(
    "build: pre-building without the deployment adapter to index Pagefind",
  );
  run("next", ["build"], { ...process.env, NEXT_ADAPTER_PATH: "" });
  run("pagefind", [
    "--site",
    ".next/server/app",
    "--output-path",
    "public/_pagefind",
  ]);
}

run("next", ["build"]);
