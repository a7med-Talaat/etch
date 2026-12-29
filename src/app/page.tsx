import { EtchApp } from "@/components/EtchApp";

const SITE_URL = "https://etchdesk.vercel.app";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "etch",
      alternateName: "etchdesk",
      url: SITE_URL,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      description:
        "Free Git & GitHub commit message generator. Turn plain English or raw git diffs into lint-scored Conventional Commits, Pull Request notes, and Keep-a-Changelog release notes.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      author: {
        "@type": "Person",
        name: "a7med-Talaat",
        url: "https://github.com/a7med-Talaat",
      },
      license: "https://github.com/a7med-Talaat/etch/blob/main/LICENSE",
      featureList: [
        "Conventional Commits 1.0 generator",
        "Visual unified git diff parser",
        "Live auto-detection of type, scope, breaking changes, tickets, and co-authors",
        "0-100 commit message quality linter",
        "GitHub Pull Request description generator",
        "Keep-a-Changelog release notes generator",
        "Shell-safe Bash and PowerShell copy commands",
        "AI agent skill endpoints (/llms.txt, /skill.md, /api/mcp)",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How do I generate a Conventional Commit message from a git diff?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Run git diff --staged in your terminal, paste the output into the Git Diff tab on etch, and click Stamp Commit Message. etch automatically detects file paths, type, scope, breaking changes, and exported symbols to generate 4 lint-scored commit variants.",
          },
        },
        {
          "@type": "Question",
          name: "Is etch free and does it require an API key?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. etch runs locally with a zero-key deterministic engine and requires no signup or API key. You can also optionally connect Groq, OpenAI, or Google Gemini with your own key.",
          },
        },
        {
          "@type": "Question",
          name: "How can AI coding agents use etch?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Point Cursor, Claude Code, Codex, Antigravity, ChatGPT, or any MCP-compatible agent to https://etchdesk.vercel.app/llms.txt, /skill.md, or /api/mcp to generate and lint commit messages automatically.",
          },
        },
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <EtchApp />
    </>
  );
}
