# cosplaying

## Vision

Developers and teams who use coding agents can tell readers when an agent
helped write a message. The attribution travels with the text, so a reader
can see it without access to the agent session.

## Problem

An agent can use the same command-line tools and accounts as a person.
The account name alone cannot tell a reader which model helped write the
text or where to find the team's AI policy. A developer who adds a byline
by hand must remember it on each write and keep it current on edits.

## Principles

- Put the disclosure where people read the text. Keep the author's text
  intact when the byline changes.
- Use the model name supplied for the write. If only the agent name is
  available, use that label. Never invent a model.
- Let teams choose the tools, wording, and policy link. Make the limits of
  each integration clear.
- Work must serve an established responsibility and respect explicit exclusions.
  Do only what the current task requests. Resolve a new responsibility or a
  conflict with the user before proceeding.

## Scope

### In scope

- Install and check coding-agent hooks that route selected commands to plugins.
- Give each plugin the model information and attribution tools it needs.
  The plugin decides which operations need attribution and when to stop a
  write that cannot carry it.
- Maintain the Git (`git`) and GitHub CLI (`gh`) plugins in core. If an
  external plugin cannot do its job through the public plugin interface,
  improve that interface.
- Create or replace a Markdown byline and render a single-line Git trailer.
  Make these tools available to developers who build their own integrations.
- Support shared defaults and user and project settings for attribution,
  plugins, and agent instructions.

### Out of scope

- All other plugins belong in userland. External contributors maintain and
  distribute those plugins separately. Core does not take ownership of them.
- The agent or caller supplies the identity. cosplaying cannot prove who
  wrote the text or detect AI use outside the commands routed through it.
- The team sets its policy. The deployer decides which disclosures the law
  requires. cosplaying does not certify compliance or provide a watermark.

## Success criteria

- A reader can see the configured attribution on a supported write without
  opening the agent session.
- Editing attributed Markdown leaves one current byline and preserves the
  rest of the text. A file used as input stays unchanged.
- A developer can check which hooks are installed and which plugins are
  enabled. A developer can add support for a command through a plugin.
