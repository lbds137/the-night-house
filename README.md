# The Night House | בית הלילה

The source of [thenighthouse.org](https://thenighthouse.org/), the website of The Night House: an
inclusive Discord community for adults (18+) centered on the Left Hand Path (LHP), open to everyone
interested in magick and the occult.

- **Visiting?** Go to [the site](https://thenighthouse.org/) or
  [join the Discord server](https://thenighthouse.org/#invite).
- **Found a mistake in the text?** See [Fix or add text](#fix-or-add-text).
- **Want to run the site yourself?** See [Development](#development).

## What's on the site

- **[Welcome](https://thenighthouse.org/)**: what the community is, how to join, and a Discord
  invite card
- **[Rules](https://thenighthouse.org/rules/)**: the server's rules
- **[Guide](https://thenighthouse.org/guide/)**: for new members: getting in, the channels, opt-in
  areas, tickets, the inactivity prune and what the name means
- **[Roles](https://thenighthouse.org/roles/)**: what each of the server's roles means, with a
  filter
- **[Glossary](https://thenighthouse.org/glossary/)**: occult and Left Hand Path terms, with an
  A–Z bar and a filter
- **[Commands](https://thenighthouse.org/commands/)**: the server's own bot commands

Each rule, glossary entry and command has a link you can copy and share.

## Fix or add text

You don't need to run the site for a small correction: edit the file on GitHub and open a pull
request.

| Page | Files |
|---|---|
| Welcome | `src/content/welcome.md`, `src/content/how-to-join.md` |
| Rules | `src/content/rules.md` |
| Guide | `src/content/guide.md` |
| Roles | `src/content/roles-intro.md`, `src/data/roles/` |
| Glossary | `src/content/glossary.md`, `docs/glossary-sources.json` |
| Commands | `src/content/commands-intro.md`, `src/data/commands.yaml` |

Pull requests are built and tested, and some edits need more than the text:

- **Glossary:** each entry has a record in `docs/glossary-sources.json`, whose `draft` field must
  match the entry exactly, so change both. Changes to an entry need a source.
- **Rules:** the server's bot keeps a copy of the numbered rules, and a test compares the site with
  a saved dump of that copy. A change to a numbered rule fails the test until both are updated;
  open the pull request anyway and leave that part to the maintainer.
- **Channel and role mentions:** `!c!channel-name!c!` renders a channel mention and
  `!r!<role id>!r!` a role mention. An unknown channel or role fails the build.

## Development

### Prerequisites

- Node.js >= 24 (the version the deploy workflow uses)
- pnpm 10 (pinned in `package.json`'s `packageManager`)
- Git

### Local Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/lbds137/the-night-house.git
   cd the-night-house
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Run the site locally:
   ```bash
   pnpm dev
   ```

4. Visit `http://localhost:4321` in your browser

`pnpm build` type-checks (`astro check`), runs the tests (`pnpm test` runs them alone) and builds
the site into `dist/`; it's the same command the deploy workflow runs, and pull requests run it as
a check.

### Project Structure

```
├── docs/               # Sources for the glossary entries
├── public/             # Served as-is: CNAME, favicons, robots.txt, link preview image
├── scripts/            # Link preview image, PR screenshots, rules text for the bot
├── src/
│   ├── assets/         # Images Astro optimizes at build time (the logo)
│   ├── content/        # Page text in Markdown
│   ├── data/           # Roles, bot commands and channel IDs (YAML)
│   ├── components/     # Header, navigation, footer, role category, invite card, permalinks
│   ├── integrations/   # Build-time link check
│   ├── layouts/        # Page shell
│   ├── lib/            # Site config and nav, Markdown rendering, page data, tests
│   ├── pages/          # One file per route
│   └── styles/         # global.css (Discord Onyx-style theme), fonts.css (the site's own fonts)
└── astro.config.mjs
```

External links in Markdown open in a new tab automatically. The build fails if a page links to a
page, file or `#anchor` on the site that doesn't exist.

### Key Technologies

- **Astro** - Static site generator
- **GitHub Pages** - Hosting, deployed by the `withastro/action` workflow
- **marked** - Markdown rendering for page text and role descriptions
- **TypeScript** - Components and the Discord invite card's live member counts
- **Noto Sans** and **Noto Sans Hebrew** - Served by the site itself, from the
  `@fontsource-variable` and `@fontsource` packages (SIL Open Font License, published at `/font-licenses.txt`);
  no page loads from a font host

## Contributing

Contributions are welcome by pull request.

### Guidelines

- Maintain the existing code style
- Test your changes locally before submitting code
- Update documentation as needed
- Be respectful and inclusive in all interactions

## Deployment

`.github/workflows/deploy.yml` builds and deploys the site to GitHub Pages on every push to `main`
(the repository's Pages source must be set to "GitHub Actions"). No manual deployment needed!

## AI-assisted development

Development of The Night House is AI-assisted, using several AI models from multiple providers,
labeled openly in the commits and pull requests that carry them. Changes land by pull request,
where an automated AI review and the build gate (type check, tests, build) check each PR
(Dependabot updates skip the AI review); the maintainer's non-draft PRs merge automatically once
review and checks pass, Dependabot's once checks pass, and the rest wait for the maintainer, who
decides product and design questions.

## License

MIT. See [LICENSE](LICENSE).

## Acknowledgments

- Discord community members who make The Night House special
- Astro and GitHub Pages teams for excellent tools
- All contributors who help improve this site

---

*"A friendly and inclusive Left Hand Path / Satanism focused server that is welcome to all"*
