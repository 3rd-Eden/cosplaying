# cosplaying

## 1.0.2

### Patch Changes

- 3505a19: Keep the GitHub About description as supplied when you create or edit a repository through the GitHub CLI, REST, or GraphQL. The plugin no longer adds a byline or reserves space for a trailer.

## 1.0.1

### Patch Changes

- 1d22f17: Allow `gh api` to create or update a GitHub Pages source with a model and explicit branch and path fields. Pass the publishing settings through unchanged.
- 398b36d: Keep GitHub repository descriptions on one line with the configured attribution trailer. Stop the write if the text with attribution exceeds 350 characters or contains control characters.
- e646a31: Allow `gh api` to approve a GitHub Actions workflow run without adding a byline. GitHub accepts no text for this operation.

## 1.0.0

### Major Changes

- b7600df: Require Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`. Support OpenCode V2 and require OpenCode V1.18.29 or later.

## 0.3.2

### Patch Changes

- f2e10a7: Handle resolved Codex code-mode shell calls and tell the agent how to wrap commands when the host only provides the outer script.

## 0.3.1

### Patch Changes

- 12f4276: Clarify Cursor model lookup: treat Auto router labels as unresolved and fall back to the system-prompt runtime model, not a persona name.

## 0.3.0

### Minor Changes

- c2b453d: Add adapter-specific guidance for finding the current model ID.

### Patch Changes

- 59bc6b8: Pass Git and GitHub help flags through.
