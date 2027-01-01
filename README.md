# cosplaying

[![A robot lifts its mask and puts a byline on a message.](assets/cosplaying.png)](https://3rd-eden.github.io/cosplaying/)

**Did you write that review, or did your coding agent?** Both can post under your GitHub account. cosplaying adds a visible AI byline to the comments your agent sends through the hook.

[Compare the comments](https://3rd-eden.github.io/cosplaying/#review) · [Install](#install-cosplaying) · [Agent hooks](#connect-your-coding-agent) · [Plugins](#use-plugins) · [Bylines](#set-the-attribution-text) · [Team defaults](#distribute-a-company-cli) · [Session instructions](#set-the-session-instructions)

## Before and after a GitHub review

A pull request rejects files that are exactly 5 MB. You and your agent spot the same problem. What does the author of the pull request see?

[![Before, river asks for a test at the 5 MB limit. After, the agent posts the same question as river with a byline that names Example Model.](assets/review.gif)](https://3rd-eden.github.io/cosplaying/#review)

When you write the comment yourself on GitHub, it appears under your name. When your agent sends it through cosplaying, the byline can name the model and link to [your team's review policy](https://3rd-eden.github.io/cosplaying/#policy). Anyone who can read the comment can see the disclosure.

A plugin decides which writes get a byline. Only [Git](plugins/git/README.md) and [GitHub CLI](plugins/gh/README.md) ship with cosplaying. Both plugins are off by default. Other tools use [external plugins](#develop-a-plugin).

A missing byline cannot tell you who wrote a comment. cosplaying only sees commands that pass through it.

## Install cosplaying

Use Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`. Install the command-line tools your plugins use. For OpenCode, use version 1.18.29 or later.

Start in your project directory.

```sh
npm install cosplaying
```

Save this as `.cosplaying.json` in the same directory to enable the GitHub CLI plugin. If you already have a project configuration, add `gh` to the plugin list. The project list replaces the user list.

```json
{ "plugins": ["gh"] }
```

### Check the setup before you install hooks

This command prints the command line the agent would use. It does not run GitHub CLI or post a comment.

```sh
npx cosplaying rewrite 'gh pr view 42'
```

The output starts with the paths to Node and cosplaying. It ends with `hook -- gh pr view 42`. If you see only `gh pr view 42`, check the plugin list in your project.

To see the byline without a GitHub account, [preview the review comment](#preview-the-review-comment).

### Connect your coding agent

Run the next command in the project where you want hooks. Keep the local installation in place. Hooks record the paths to Node and cosplaying on this machine.

```sh
npx cosplaying install --harness codex --project-dir .
```

Open `/hooks` in Codex. Review and approve the cosplaying command. Start a new session. When the agent calls a configured tool, the plugin gets the command and the session's model information. Open the [Git](plugins/git/README.md) or [GitHub CLI](plugins/gh/README.md) guide to try a supported write and check the result.

To select another agent, replace `codex` with its harness ID. A harness is the agent that runs the hooks.

| Agent | Harness ID | Setup |
| --- | --- | --- |
| Claude Code | `claude-code` | Review the hooks and accept workspace trust when prompted. |
| Codex | `codex` | Review the command in `/hooks` after installation or repair. |
| Cursor | `cursor` | Use project hooks for cloud agents. |
| Gemini CLI | `gemini` | Review new or changed hooks at the prompt. |
| OpenCode | `opencode` | Check the installed plugin file. |
| Pi | `pi` | Check the installed extension file. |

See the [agent files and events](packages/adapters/README.md) for each harness.

### Install hooks for a project

Omit `--harness` to install hooks for all six agents, even those absent from `PATH`. This writes their configuration files in the current project. It leaves plugin selection to you.

```sh
npx cosplaying install --project-dir .
```

### Install hooks for your account

For hooks that serve multiple projects, use a stable installation. A global install puts the command on your shell path. The next steps change your user settings and install all six user hooks. Enable only plugins whose tools are on `PATH`.

```sh
npm install -g cosplaying
cosplaying plugin enable git
cosplaying install
cosplaying doctor
```

Review the hooks in each agent and start a new session. For a local install, keep using `npx` as in the rest of this guide.

`doctor` checks the configuration, plugins and **all user hooks**. With `--project-dir .` it also expects all project hooks. A Codex-only install can work while the report lists missing hooks for other agents. Missing agent executables are informational. A missing executable for an enabled tool is a finding. Only the agent can confirm hook approval.

```sh
npx cosplaying doctor --project-dir .
```

### Repair or remove hooks

If the Node.js path changes, run the repair from the installation that owns the hooks. For project hooks, add `--project-dir .`.

```sh
npx cosplaying doctor --repair
```

After you install or repair the hooks, approve the Codex hooks again through `/hooks`. Codex uses the hook hash to record approval.

If an `rtk hook` entry follows cosplaying, doctor moves the cosplaying hook to the end. This hook sequence prevents `rtk` from removing the cosplaying command prefix.

To remove all user hooks, run this command before you remove the package.

```sh
npx cosplaying uninstall
```

To remove all project hooks, run the next command in that project. To remove only the Codex hooks, add `--harness codex`.

```sh
npx cosplaying uninstall --project-dir .
```

Uninstall removes only hooks that cosplaying owns. It does not replace or delete an unmarked Pi or OpenCode extension file.

## Use plugins

The first two commands enable the bundled plugins for your account. The last two disable them. Run only the commands you need.

```sh
npx cosplaying plugin enable git
npx cosplaying plugin enable gh
npx cosplaying plugin disable git
npx cosplaying plugin disable gh
```

Run `npx cosplaying plugin list` in the target directory to check the result. If the CLI reports that project settings keep a plugin disabled, add its name to the project's `plugins` list. Run the enable command again if you also want it in your user settings.

The plugin documents give the supported operations and restrictions.

| Plugin | Documentation |
| --- | --- |
| Git | [Git plugin](plugins/git/README.md) |
| GitHub CLI | [GitHub CLI plugin](plugins/gh/README.md) |

### Supply the model name

Installed hooks use the model from the agent session. If no session model is available, the hooks check `COSPLAYING_MODEL` and then use the harness label.

To check a direct call with the Git plugin enabled, supply the model before `--`. This read prints your Git version.

```sh
npx cosplaying hook --model "Model B" -- git --version
```

For a real write, replace `Model B` with the current model ID. You can also set `COSPLAYING_MODEL` in the environment.

For a direct command, cosplaying selects the first available model source in this sequence.

1. `--model` or `--model-base64`.
2. `COSPLAYING_MODEL`.
3. The label for `--harness`, if you supply this option.

Without these sources, the model name is empty. A plugin must stop a text write if the model name is empty.

Use plain text with `--model`. Installed hooks use `--model-base64` for base64url text. An empty option value or an incorrect encoding stops the command.

### Know the hook limits

The shell hook routes both reads and writes through the `hook` command. The plugin decides when to add attribution.

The shell hook can change commands in pipelines, substitutions, loops, and unquoted heredocs. It cannot change commands inside script files, `eval` strings, or `bash -c` strings.

For those commands, call `npx cosplaying hook` directly. For an `rtk` command prefix, the hook uses `rtk proxy`. It does not change command text inside an `rtk run` string.

If a plugin stops a command, correct the input. If you cannot correct the input, get instructions from the user. Do not bypass cosplaying.

### Install a plugin from a directory or repository

Install only plugins you trust. They run code on your machine. After you [create the example package](#create-the-package), run these commands from the directory that contains `my-plugin`. Skip this step if you already installed it.

```sh
npx cosplaying plugin install ./my-plugin
npx cosplaying plugin list
```

For a GitHub repository, replace `./my-plugin` with the owner and repository name in the form `OWNER/REPOSITORY`.

Installed plugins load automatically. To replace an installed plugin, first remove it.

```sh
npx cosplaying plugin uninstall my-plugin
npx cosplaying plugin install ./my-plugin
```

## Set the attribution text

Use one of these configuration filenames.

- `.cosplaying.json`
- `.cosplaying.yaml`
- `.cosplaying.yml`

For user settings, put the file in `~/.config/cosplaying`. For project settings, put the file in your project directory.

`cosmiconfig` searches for project settings from the current directory. Its project search stops at a directory with `package.json`. Built-in defaults come first, followed by company defaults, user settings and project settings.

Subsequent settings replace previous settings. The `variables` objects merge. A project `plugins` list replaces the user list.

To use both plugins, save this example as `.cosplaying.json`. Replace the example URL with your policy URL. With the default template, the link text is “cosplaying”. Use your own link text when you point to a team policy.

```json
{
  "link": "https://example.com/ai-policy",
  "plugins": ["git", "gh"],
  "variables": { "team": "Docs" },
  "attribution": {
    "templates": {
      "markdown": "AI model: {model}. Team: {team}. [AI policy]({link}).",
      "trailer": "{model} via cosplaying ({link})."
    }
  }
}
```

`{model}` contains the model name. `{link}` contains the policy URL. The `variables` object supplies other template values, such as `{team}`.

`replaces` fills the template values. The `{model}` tag is optional. cosplaying does not check tag names against a fixed list.

Both default templates link to `https://github.com/3rd-eden/cosplaying`.

| Template | Default text |
| --- | --- |
| `markdown` | `> 🤖 Authored by {model} via [cosplaying]({link}). AI Assisted text may contain mistakes, please verify.` |
| `trailer` | `{model} via cosplaying ({link}). AI Assisted text may contain mistakes, please verify.` |

The Markdown renderer adds these markers around the byline.

```html
<!-- cosplaying:attribution -->
<!-- /cosplaying:attribution -->
```

Do not put these markers in a template. The trailer renderer adds the `AI-Assisted-By:` key. The trailer text must stay on one line. A policy URL must use HTTP or HTTPS.

Do not set `model` or `attribution.model` in a configuration file. Supply the model for each command or agent session.

### Preview the review comment

Use the [attribution API](packages/attribution/README.md) to preview the Markdown for the GitHub comment. This example runs locally. It uses your settings and a sample model name. Save it as `preview.mjs` in the directory where you installed cosplaying.

```js
import { annotateMarkdown } from 'cosplaying/attribution';
import { loadConfig } from 'cosplaying/config';

const { markdown, link, variables } = loadConfig();
const comment = 'A 5 MB file should pass. Can we use `>` here and add a test at the limit?';

process.stdout.write(annotateMarkdown(comment, {
  model: 'Example Model',
  template: markdown,
  link,
  variables,
}));
```

```sh
node preview.mjs
```

With the default settings, the comment looks like this on GitHub.

A 5 MB file should pass. Can we use `>` here and add a test at the limit?

> 🤖 Authored by Example Model via [cosplaying](https://github.com/3rd-eden/cosplaying). AI Assisted text may contain mistakes, please verify.

The terminal also shows the HTML markers around the byline. Try the [team policy example](https://3rd-eden.github.io/cosplaying/#policy) and run the preview again to check the link and wording before your agent posts a review.

## Distribute a company CLI

Add `cosplaying` as a dependency of your npm package. Set its `bin` to an executable Node script such as `bin/company-ai.mjs`. For example, set `"bin": { "company-ai": "./bin/company-ai.mjs" }` in `package.json`.

```js
#!/usr/bin/env node
import cosplaying from 'cosplaying';

process.exitCode = await cosplaying({
  entrypoint: import.meta.url,
  defaults: {
    plugins: ['git', 'gh'],
    attribution: {
      link: 'https://example.com/ai-policy',
      templates: {
        markdown: '> AI-assisted by {model}. See the [company AI policy]({link}).',
        trailer: '{model} ({link})',
      },
    },
  },
});
```

From the package root, run `node bin/company-ai.mjs install` to register the wrapper with your harnesses. The `entrypoint` tells cosplaying which script to run for installed hooks, rewritten commands, and the session prompt. User and project settings can replace the company attribution and plugin defaults. A `plugins` setting replaces the full list.

`cosplaying(options)` reads the arguments from the command line. To supply arguments in code, call `cosplaying(options, ['--help'])`.

## Set the session instructions

The session start hook sends instructions to the coding agent. Set those instructions with `prompts` in the same configuration file.

`prompts.session` is used when one or more plugins change shell commands. `prompts.empty` is used when no plugin changes shell commands. `attribution.templates.session` supplies the session text when `prompts.session` is absent. `attribution.templates.empty` supplies the empty text when `prompts.empty` is absent.

Add the following `prompts` object to the settings above to reuse the team name and link.

```json
{
  "prompts": {
    "session": "You are running in {harness}. For {commands}, prefix the command with {executable} hook --model <current model id> --. Team: {team}. Policy: {link}.\n\n{modelGuidance}",
    "empty": "No cosplaying plugins are installed for {harness}. Do not invent wrapped commands."
  }
}
```

`{harness}` is the coding agent name. `{commands}` is the plugin command list in alphabetical order. `{executable}` is the cosplaying command. `{model}` is the model name for the session. `{modelGuidance}` tells the agent where to find its model ID in the current session. If no model ID is available, the agent uses its self-reported name, then the harness name. It does not ask the user. Adapters add host-specific details. Include this variable in a custom session template to show the guidance. `{link}` is the policy URL. The `variables` object supplies other values, such as `{team}`.

<details>
<summary>Read the default session instructions</summary>

| Prompt | Default text |
| --- | --- |
| `session` | `For authored writes with {commands}, prefix the command with {executable} hook --model <current model id> --. You are running in {harness}. When you know the model id, pass it as plain text with --model. Installed hooks pass --model-base64 for you. Write authored text in ASD-STE100 Simplified Technical English. If a command is blocked, correct the input or ask the user. Never bypass cosplaying for those commands.{modelGuidance}` |
| `empty` | `No cosplaying plugins are installed. Do not invent wrapped commands. Write authored text in ASD-STE100 Simplified Technical English.` |

</details>

If the hook order check fails, the agent also gets the hook file names and a repair instruction.

## Develop a plugin

![The core package includes Git and GitHub CLI. A separate package uses the same plugin interface for another command.](assets/plugin-ownership.png)

Core maintains only `git` and `gh`. Publish and maintain plugins for other commands in your own packages. If the public interface prevents a plugin from doing its job, [describe the missing operation](https://github.com/3rd-Eden/cosplaying/issues) so we can improve the interface.

A plugin is a Node.js package. Use ESM JavaScript. The package name identifies the command that the plugin controls. For a scoped package, the command name excludes the scope.

For example, the included package named `git` controls the `git` command. The command executable must also be available on `PATH`.

The CLI reserves `hook`, `agent-hook`, `rewrite`, `install`, `uninstall`, `doctor` and `plugin`.

### Create the package

1. Create a directory named `my-plugin`.

2. Add this `package.json` file.

   ```json
   {
     "name": "my-plugin",
     "version": "1.0.0",
     "type": "module",
     "main": "./index.js"
   }
   ```

3. Add `my-plugin/index.js` with the entry point from the next section.

4. Install the plugin.

   ```sh
   npx cosplaying plugin install ./my-plugin
   ```

5. Read the plugin list.

   ```sh
   npx cosplaying plugin list
   ```

Set `name` in `package.json` to the command that your plugin controls. The name `my-plugin` is a placeholder. For complete implementations, refer to the [Git plugin](plugins/git/index.js) and the [GitHub CLI plugin](plugins/gh/index.js).

For development without an installed copy, add the plugin directory to your project configuration.

```json
{
  "plugins": ["git", "gh", "./my-plugin"]
}
```

A relative plugin path starts at the current directory.

### Implement the entry point

The default export is an asynchronous function with this interface.

```js
export default async function run(args, context) {
  // Apply the command rules here.
  const result = await context.spawn(context.realBin, args, {
    cwd: context.cwd,
    env: context.env,
    stdio: 'inherit',
  });
  return result?.status ?? 1;
}
```

This example only passes arguments to the executable. It does not add attribution. The function must return a numeric exit code.

Optional named exports control help text and shell hooks.

| Export | Function |
| --- | --- |
| `description` | Supplies the plugin help text. |
| `examples` | Supplies an array of example commands for help text. |
| `intercept` | Enables automatic shell changes. The default is `true`. |

If `intercept` is `false`, call the plugin directly with `npx cosplaying hook`.

### Use the context

cosplaying passes these values to the entry point.

| Value | Function |
| --- | --- |
| `args` | Contains the command arguments, without the command name. |
| `context.model` | Contains the model name or an empty string. |
| `context.harness` | Contains the harness ID or an empty string. |
| `context.cwd` | Contains the current directory. |
| `context.env` | Contains the child process environment. |
| `context.realBin` | Contains the executable path. |
| `context.spawn` | Starts a child process and supplies its `status`. |
| `context.stdin`, `context.stdout`, `context.stderr` | Supply the input, output, and error streams. |
| `context.attribution.annotateMarkdown(text)` | Adds the Markdown byline to text. |
| `context.attribution.renderTrailer()` | Supplies the `AI-Assisted-By` key and its value. |

Always pass `context.env` to child processes. It contains `COSPLAYING_INSIDE_HOOK=1`. This value prevents a nested hook from adding attribution again.

To select an executable directly, set `COSPLAYING_<COMMAND>_BIN` to an absolute file path. Use uppercase letters for `<COMMAND>`. Replace each character other than a letter or digit with `_`.

### Control text writes

Your plugin must identify the operations that write text. Apply these rules before the child process starts.

1. If the model name is empty, stop the text write.
2. Add attribution through the helpers in `context.attribution`.
3. If an attribution helper throws an error, stop the text write.
4. Use a temporary copy for file input.
5. Keep the source file unchanged.

Use `withAttributedCopy` from `cosplaying/plugin` for UTF-8 file input. It makes a temporary copy with mode `0600`. It removes the copy after your callback completes.

To stop a text write, import `block` at the top of the module. This example shows the guard inside a plugin that handles only text writes. Install cosplaying in the plugin package so it can resolve the import.

```js
import { block } from 'cosplaying/plugin';

export default async function run(args, context) {
  if (!context.model) {
    block(context.stderr, 'This text write needs a model. Use --model <name> or set COSPLAYING_MODEL.');
    return 2;
  }
  // Add attribution before you run the tool.
}
```

This fragment shows only the error path. `block` writes the error message to the error stream. Return exit code `2` to stop execution before you start a child process. The [complete plugin example](packages/plugin/README.md#write-a-plugin) also shows how to handle a valid model.

The error message must identify the incorrect input and the necessary correction. Do not recommend a command that bypasses cosplaying.

For more details, refer to the [plugin API](packages/plugin/README.md) and the [attribution API](packages/attribution/README.md).

## Attribution limits

A byline is a disclosure that people can read. It provides no cryptographic proof of authorship.

A deployer can use the Markdown block as a disclosure when [EU AI Act Article 50(4)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50) applies. cosplaying does not decide whether Article 50(4) applies to a text.

The `AI-Assisted-By` trailer is not an Article 50(2) machine-readable marking solution. This project does not claim Article 50(2) compliance.

## Command help and errors

Use the built-in help to check the options for each command.

```sh
npx cosplaying --help
npx cosplaying hook --help
npx cosplaying plugin --help
```

`rewrite` prints command text with the hook changes. `agent-hook` processes events from a coding agent. Use it only from a hook.

For error causes and corrections, refer to the [error catalog](docs/errors.md).

## Project

[Report an issue](https://github.com/3rd-Eden/cosplaying/issues) · [Contributing and releases](CONTRIBUTING.md) · [MIT license](LICENSE)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
