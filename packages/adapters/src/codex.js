import path from 'node:path';
import { parse } from 'acorn';
import { ancestor, simple } from 'acorn-walk';
import { Harness } from './harness.js';

const EXEC_COMMAND = new Set(['exec_command', 'functions.exec_command']);
const CODE_MODE = new Set(['exec', 'functions.exec']);

function staticValue(node) {
  if (node.type === 'Literal') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return undefined;
}

function propertyName(key, computed) {
  return !computed && key.type === 'Identifier' ? key.name : staticValue(key);
}

function literalCommand(args) {
  if (args?.type !== 'ObjectExpression') return undefined;
  // Read backward so a later property or spread can override an earlier cmd.
  for (const property of args.properties.toReversed()) {
    if (property.type === 'SpreadElement') return undefined;
    const name = propertyName(property.key, property.computed);
    if (name === undefined) return undefined;
    if (name === 'cmd') {
      if (property.kind !== 'init') return undefined;
      const value = staticValue(property.value);
      return typeof value === 'string' ? value : undefined;
    }
  }
  return undefined;
}

/**
 * Codex adapter.
 *
 * Hooks are written to `.codex/hooks.json` in the project, or in the home directory when no project is set. Codex must trust the hook command in `/hooks` before it will run.
 */
export class Codex extends Harness {
  id = 'codex';

  label = 'Codex';

  binary = 'codex';

  /**
   * Returns the Codex hooks file for this scope.
   *
   * @param {object} options
   * @param {string} options.home User home directory. Used when `projectDir` is omitted.
   * @param {string} [options.projectDir] Project directory. When set, the file is `<projectDir>/.codex/hooks.json`.
   * @returns {string} Absolute path of `hooks.json`.
   */
  file({ home, projectDir }) {
    return path.join(projectDir || home, '.codex', 'hooks.json');
  }

  /**
   * Lists the Codex events that install registers.
   *
   * SessionStart supplies the prompt. PreToolUse rewrites shell commands.
   *
   * @returns {string[]} `SessionStart` and `PreToolUse`.
   */
  events() {
    return ['SessionStart', 'PreToolUse'];
  }

  /**
   * Reports whether a Codex tool name carries a shell command.
   *
   * Unified exec uses `cmd`, Bash uses `command`, and code mode supplies a script.
   *
   * @param {string} name Tool name from the hook payload.
   * @returns {boolean} True for Bash, unified exec, and code mode.
   */
  matchesShellTool(name) {
    return name === 'Bash' || name === 'bash' || EXEC_COMMAND.has(name) || CODE_MODE.has(name);
  }

  /**
   * Reads the shell command from a Codex pre-tool payload.
   *
   * `exec_command` stores the text in `cmd`. Other shell tools use the base `command` field.
   *
   * @param {Record<string, unknown>} input JSON object from Codex.
   * @returns {{container: string, field: string, command: string} | null} The object key, the field name, and the command text. Null when the command field is not a string.
   */
  extractCommand(input) {
    const toolName = input.tool_name || input.toolName || '';
    if (EXEC_COMMAND.has(toolName)) {
      for (const container of ['tool_input', 'toolInput']) {
        const value = input[container];
        if (value && typeof value === 'object' && typeof value.cmd === 'string') {
          return { container, field: 'cmd', command: value.cmd };
        }
      }
    }
    return super.extractCommand(input);
  }

  /**
   * Reads inspectable shell commands from a host's outer code-mode hook.
   * Codex can rewrite resolved nested arguments. Freeform script input has no
   * documented rewrite format, so use these commands only to decide whether to deny.
   * @param {Record<string, unknown>} input JSON object from Codex.
   * @returns {{commands: string[], unresolved: boolean} | null} Null for other tools.
   */
  inspectCodeMode(input) {
    if (!CODE_MODE.has(input.tool_name || input.toolName)) return null;
    const value = input.tool_input ?? input.toolInput;
    const source = typeof value === 'string' ? value : value?.code;
    const commands = [];
    let unresolved = false;
    if (typeof source !== 'string') return { commands, unresolved: true };
    try {
      const script = parse(source, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        allowReturnOutsideFunction: true,
      });
      const bindings = new Map();
      simple(script, {
        VariableDeclarator({ id, init }) {
          if (init?.type !== 'Identifier') return;
          if (!bindings.has(init.name)) bindings.set(init.name, []);
          bindings.get(init.name).push(id);
        },
      });

      // Resolve namespace aliases before inspecting use sites. A function can
      // reference a binding declared later in the script.
      const toolObjects = new Set(['tools']);
      const shellAliases = new Set();
      const computedAliases = new Set();
      for (const namespace of toolObjects) {
        for (const binding of bindings.get(namespace) || []) {
          if (binding.type === 'Identifier') toolObjects.add(binding.name);
          if (binding.type !== 'ObjectPattern') continue;
          for (const property of binding.properties) {
            if (property.type !== 'Property') continue;
            const name = propertyName(property.key, property.computed);
            if (name !== undefined && !EXEC_COMMAND.has(name)) continue;
            const alias = property.value.type === 'AssignmentPattern' ? property.value.left : property.value;
            if (alias.type !== 'Identifier') {
              unresolved = true;
              continue;
            }
            if (name === undefined) computedAliases.add(alias.name);
            else shellAliases.add(alias.name);
          }
        }
      }

      const inspectCall = (node, parent) => {
        const command = parent?.type === 'CallExpression' && parent.callee === node
          ? literalCommand(parent.arguments[0])
          : undefined;
        if (command === undefined) unresolved = true;
        else commands.push(command);
      };
      ancestor(script, {
        Identifier(node, _state, ancestors) {
          if (computedAliases.has(node.name)) unresolved = true;
          else if (shellAliases.has(node.name)) inspectCall(node, ancestors.at(-2));
        },
        MemberExpression(node, _state, ancestors) {
          if (node.object.type !== 'Identifier' || !toolObjects.has(node.object.name)) return;
          const name = propertyName(node.property, node.computed);
          if (name === undefined) unresolved = true;
          else if (EXEC_COMMAND.has(name)) inspectCall(node, ancestors.at(-2));
        },
      });
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      unresolved = true;
    }
    return { commands, unresolved };
  }

  /**
   * Reports that Codex must deny a shell event whose command cannot be read.
   *
   * An unreadable command cannot be checked for a wrapped plugin, so it is not run.
   *
   * @returns {boolean} True.
   */
  denyUnreadable() {
    return true;
  }

  /**
   * Returns instructions for finding Codex's current model ID.
   *
   * Codex stores model IDs in the current session JSONL file under its session directory.
   *
   * @returns {string} Model lookup instructions for the session prompt.
   */
  modelGuidance() {
    return `${super.modelGuidance()} For Codex, check this session's JSONL file under \`~/.codex/sessions\`. Read \`payload.state.model.model\` or \`payload.thread_settings.model\`.`;
  }

  /**
   * Returns the note that tells the operator to trust the new Codex hooks.
   *
   * Codex does not run a hook until `/hooks` records approval for that command.
   *
   * @returns {string} One-line note with a trailing newline.
   */
  installedNote() {
    return 'Codex CLI: run /hooks, review cosplaying\'s PreToolUse command, then trust it.\n';
  }

  /**
   * Returns the note that tells the operator to trust Codex hooks again after a repair.
   *
   * Codex stores approval against the hook hash. A rewritten command is a new hash.
   *
   * @returns {string} One-line note with a trailing newline.
   */
  retrustNote() {
    return 'Codex CLI: run /hooks, review cosplaying\'s updated hook definitions, then trust them again.\n';
  }
}
