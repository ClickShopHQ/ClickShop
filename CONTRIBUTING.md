# Contributing

Thanks for helping. Issues and pull requests are welcome.

- Open an issue first for anything bigger than a small fix, so we can agree on the direction.
- Keep pull requests small and focused. CI must pass: typecheck, unit tests and both builds
  (`.github/workflows/ci.yml`).
- Texts shown to shoppers go in the dictionaries under `apps/storefront/src/lib/i18n/texts/`, in every language.
- Do not add secrets, real customer data or `.env` files.
- Leave the extension points (`src/pro`, `pro.config.ts`, `pro.next.js`) as empty stubs.

This repository is published from ClickPress's own monorepo, release by release. An accepted pull request is
merged there and appears here in the next release, with your authorship kept in the commit.

By contributing you agree that your work is released under the MIT License.
