# Pull Request Rules

These rules apply when drafting or creating a pull request.

## Language

- Write the pull request title and body in English.
- Use a single-line Conventional Commit subject for the title, following `.agents/rules/commit.md`.

## Content

- Describe what changed, the affected areas of the repository, verification performed (automated
  checks and live DSH checks separately), and any deployment or migration step.
- Report only checks that were actually run. Note the known DSH slot-shadowing limitation and any
  themes, locales, or interaction paths that were not verified.
- Keep the pull request focused on one problem.
