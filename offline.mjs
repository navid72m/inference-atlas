import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const result = await build({
  entryPoints: ["src/main.tsx"],
  outfile: "dist/script.js",
  write: false,
  bundle: true,
  minify: true,
  loader: { ".woff2": "dataurl", ".woff": "dataurl" },
  define: { "process.env.NODE_ENV": '"production"' },
});
const code = (ext) => result.outputFiles.find((x) => x.path.endsWith(ext)).text;
writeFileSync(
  "Inference-Atlas.html",
  readFileSync("index.html", "utf8")
    .replace("</head>", () => "<style>" + code(".css") + "</style></head>")
    .replace(
      /<script.*<\/script>/,
      () =>
        "<script>" +
        code(".js").replace(/<\/script/gi, "<\\/script") +
        "</script>",
    ),
);
const notices = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "@fontsource-variable/inter",
  "@fontsource/ibm-plex-mono",
]
  .map(
    (pkg) =>
      pkg + "\n" + readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"),
  )
  .join("\n\n");
writeFileSync("THIRD_PARTY.txt", notices);
writeFileSync("dist/THIRD_PARTY.txt", notices);
writeFileSync(
  "Inference-Atlas.html",
  readFileSync("Inference-Atlas.html", "utf8") +
    "\n<!--\n" +
    notices.replaceAll("--", "–") +
    "\n-->",
);
