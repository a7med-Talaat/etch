import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "etch — Git Commit Message Generator & Workbench",
    short_name: "etch",
    description:
      "Turn plain English or raw git diffs into clean Conventional Commits, PR descriptions, and release changelogs — free, local-first, and agent-ready.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f131c",
    theme_color: "#d84f28",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
