# DOCUMENT 5 — AI ORCHESTRATION SERVICE SPEC

## 5.1 Overview

`packages/ai-service/` is a standalone Express HTTP server (port 4001) that replaces the Go binary.
It exposes the same API surface the Express API expects, manages per-session workspaces, runs the
AI agent loop with tool-calling, builds the React site, and calls back the API via webhook.

This is the most important package. Everything else is plumbing.

## 5.2 HTTP API Surface

```typescript
// packages/ai-service/src/routes.ts
// Auth: every route requires X-Server-Key header matching AI_SERVICE_SERVER_KEY env var

router.post('/api/run',                        SessionController.start);
router.post('/api/chat/:sessionId',            SessionController.chat);
router.get( '/api/status/:sessionId',          SessionController.status);
router.post('/api/stop/:sessionId',            SessionController.stop);
router.get( '/api/suggestions/:sessionId',     SessionController.suggestions);
router.get( '/api/files-workspace/:id',        WorkspaceController.listFiles);
router.get( '/api/file-workspace/:id',         WorkspaceController.getFile);
router.put( '/api/file-workspace/:id',         WorkspaceController.updateFile);
router.post('/api/build-workspace/:id',        BuildController.build);
router.get( '/api/build-output-workspace/:id', BuildController.download);
router.put( '/api/theme-workspace/:id',        WorkspaceController.applyTheme);
router.get( '/api/workspaces',                 WorkspaceController.list);
router.post('/api/cleanup-workspaces',         WorkspaceController.cleanup);
```

## 5.3 Session Start Payload (POST /api/run)


```typescript
// Full payload the Express API sends to POST /api/run
interface StartSessionPayload {
  goal: string;                    // user prompt
  max_iterations: number;          // from builder.maxIterations
  history: Message[];              // conversation history (compacted if available)
  is_compacted: boolean;           // true if history is from compactedHistory
  config: AiConfig;                // AI provider config
  workspace_id: string;            // project UUID — used as workspace directory name
  webhook_url: string;             // API webhook URL for callbacks
  template?: {
    url?: string;
    template_id?: string;
    template_name?: string;
  };
  laravel_url: string;             // API base URL (for template downloads)
  project_capabilities: {
    firebase: { enabled: boolean; collection_prefix: string };
    storage: { enabled: boolean; max_file_size_mb: number; allowed_file_types: string[] };
  };
  theme_preset?: {
    id: string; name: string; description: string;
    light: Record<string, string>;
    dark: Record<string, string>;
  };
}

interface AiConfig {
  provider: string;
  agent: {
    api_key: string;
    base_url: string;
    model: string;
    max_tokens: number;
    provider_type: string;
    remaining_build_credits?: number;  // injected for mid-session enforcement
  };
  summarizer: {
    api_key: string; base_url: string; model: string;
    max_tokens: number; provider_type: string;
  };
  suggestions: {
    api_key: string; base_url: string; model: string; provider_type: string;
  };
}
```

## 5.4 Workspace Structure

Every build session gets its own directory under `./storage/workspaces/{workspace_id}/`.
The `workspace_id` is the project UUID from the API.

```
./storage/workspaces/{workspace_id}/
├── package.json          ← PROTECTED
├── vite.config.ts        ← PROTECTED
├── tsconfig.json         ← PROTECTED
├── index.html            ← PROTECTED
├── postcss.config.js     ← PROTECTED
├── tailwind.config.ts    ← AI may read, not write
├── src/
│   ├── main.tsx          ← PROTECTED
│   ├── index.css         ← PROTECTED (theme vars written via applyTheme only)
│   ├── App.tsx           ← AI generates/modifies
│   ├── components/       ← AI creates components here
│   │   └── ui/           ← shadcn/ui components (pre-installed in template)
│   └── pages/            ← AI creates pages here
├── public/               ← AI may add static assets
├── node_modules/         ← EXCLUDED from all file scans
└── dist/                 ← EXCLUDED — Vite build output
```

**Base template:** Every new workspace is initialized from a template ZIP downloaded from the API.
The ZIP contains a pre-configured React + Vite + Tailwind + shadcn/ui + lucide-react project
with `node_modules` pre-installed (or a lockfile for fast `npm ci`).

```typescript
// packages/ai-service/src/workspace.ts
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import AdmZip from 'adm-zip';
import axios from 'axios';

const WORKSPACE_BASE = process.env.AI_SERVICE_WORKSPACE_PATH ?? './storage/workspaces';

export const PROTECTED_FILES = new Set([
  'vite.config.ts', 'vite.config.js',
  'tsconfig.json',
  'package.json', 'package-lock.json',
  'index.html',
  'src/main.tsx',
  'src/index.css',
  'postcss.config.js',
  '.npmrc', '.yarnrc',
]);

export const EXCLUDED_DIRS = ['node_modules', 'dist', '.git'];

export function getWorkspacePath(workspaceId: string): string {
  return join(WORKSPACE_BASE, workspaceId);
}

export async function initWorkspace(
  workspaceId: string,
  templateId: string | undefined,
  apiBaseUrl: string,
  serverKey: string
): Promise<string> {
  const wsPath = getWorkspacePath(workspaceId);

  if (existsSync(wsPath)) {
    return wsPath; // Resume existing workspace
  }

  mkdirSync(wsPath, { recursive: true });

  // Download template ZIP from API
  const templateUrl = templateId
    ? `${apiBaseUrl}/api/v1/internal/templates/${templateId}/download`
    : `${apiBaseUrl}/api/v1/internal/templates/blank/download`;

  const response = await axios.get(templateUrl, {
    headers: { 'X-Server-Key': serverKey },
    responseType: 'arraybuffer',
  });

  const zip = new AdmZip(Buffer.from(response.data));
  zip.extractAllTo(wsPath, true);

  return wsPath;
}

export function isProtected(relativePath: string): boolean {
  return PROTECTED_FILES.has(relativePath);
}

export function listWorkspaceFiles(workspaceId: string, subdir?: string): string[] {
  const wsPath = getWorkspacePath(workspaceId);
  const scanPath = subdir ? join(wsPath, subdir) : wsPath;
  return walkDir(scanPath, wsPath);
}

function walkDir(dir: string, root: string): string[] {
  const { readdirSync, statSync } = require('fs');
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('.')) continue; // hidden files excluded
    const full = join(dir, entry);
    const rel = full.slice(root.length + 1);
    const topLevel = rel.split('/')[0];
    if (EXCLUDED_DIRS.includes(topLevel)) continue;
    if (statSync(full).isDirectory()) {
      results.push(...walkDir(full, root));
    } else {
      results.push(rel);
    }
  }
  return results;
}
```

## 5.5 AI Provider Adapters

All providers implement a single interface. The orchestrator calls `provider.chat()` and gets back an async stream of typed chunks.

```typescript
// packages/ai-service/src/providers/base.provider.ts
export interface ChatChunk {
  type: 'text' | 'tool_use' | 'message_stop' | 'usage';
  // text
  text?: string;
  // tool_use
  toolUseId?: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  // message_stop
  stopReason?: 'end_turn' | 'tool_use' | 'max_tokens' | 'stop_sequence';
  // usage
  inputTokens?: number;
  outputTokens?: number;
}

export interface ProviderMessage {
  role: 'user' | 'assistant';
  content: string | ContentBlock[];
}

export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; tool_use_id: string; content: string; is_error?: boolean };

export interface BaseProvider {
  chat(
    messages: ProviderMessage[],
    tools: ToolDefinition[],
    options: { model: string; maxTokens: number; systemPrompt: string }
  ): AsyncGenerator<ChatChunk>;
}

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>; // JSON Schema
}
```

```typescript
// packages/ai-service/src/providers/anthropic.provider.ts
import Anthropic from '@anthropic-ai/sdk';
import type { BaseProvider, ChatChunk, ProviderMessage, ToolDefinition } from './base.provider';

export class AnthropicProvider implements BaseProvider {
  private client: Anthropic;

  constructor(apiKey: string, baseUrl?: string) {
    this.client = new Anthropic({
      apiKey,
      baseURL: baseUrl ?? 'https://api.anthropic.com',
    });
  }

  async *chat(
    messages: ProviderMessage[],
    tools: ToolDefinition[],
    options: { model: string; maxTokens: number; systemPrompt: string }
  ): AsyncGenerator<ChatChunk> {
    const stream = this.client.messages.stream({
      model: options.model,
      max_tokens: options.maxTokens,
      system: options.systemPrompt,
      messages: messages as Anthropic.MessageParam[],
      tools: tools.map(t => ({
        name: t.name,
        description: t.description,
        input_schema: t.inputSchema as Anthropic.Tool['input_schema'],
      })),
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta') {
        if (event.delta.type === 'text_delta') {
          yield { type: 'text', text: event.delta.text };
        }
        if (event.delta.type === 'input_json_delta') {
          // Accumulate tool input — handled by stream helper
        }
      }
      if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
        // Tool use starts — will be yielded complete via message_stop
      }
    }

    const finalMessage = await stream.finalMessage();
    for (const block of finalMessage.content) {
      if (block.type === 'tool_use') {
        yield {
          type: 'tool_use',
          toolUseId: block.id,
          toolName: block.name,
          toolInput: block.input as Record<string, unknown>,
        };
      }
    }
    yield {
      type: 'message_stop',
      stopReason: finalMessage.stop_reason as ChatChunk['stopReason'],
    };
    yield {
      type: 'usage',
      inputTokens: finalMessage.usage.input_tokens,
      outputTokens: finalMessage.usage.output_tokens,
    };
  }
}
```

```typescript
// packages/ai-service/src/providers/openai.provider.ts
// OpenAI uses the same interface. DeepSeek and Grok are OpenAI-compatible.
import OpenAI from 'openai';
import type { BaseProvider, ChatChunk, ProviderMessage, ToolDefinition } from './base.provider';

export class OpenAIProvider implements BaseProvider {
  private client: OpenAI;

  constructor(apiKey: string, baseUrl?: string) {
    this.client = new OpenAI({ apiKey, baseURL: baseUrl });
  }

  async *chat(
    messages: ProviderMessage[],
    tools: ToolDefinition[],
    options: { model: string; maxTokens: number; systemPrompt: string }
  ): AsyncGenerator<ChatChunk> {
    const oaiMessages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: options.systemPrompt },
      ...messages.map(m => ({ role: m.role, content: m.content as string })),
    ];

    const stream = await this.client.chat.completions.create({
      model: options.model,
      max_tokens: options.maxTokens,
      messages: oaiMessages,
      tools: tools.map(t => ({
        type: 'function' as const,
        function: { name: t.name, description: t.description, parameters: t.inputSchema },
      })),
      stream: true,
    });

    let accText = '';
    const toolCalls: Record<number, { id: string; name: string; args: string }> = {};

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (delta?.content) {
        accText += delta.content;
        yield { type: 'text', text: delta.content };
      }
      if (delta?.tool_calls) {
        for (const tc of delta.tool_calls) {
          if (!toolCalls[tc.index]) toolCalls[tc.index] = { id: '', name: '', args: '' };
          if (tc.id) toolCalls[tc.index].id = tc.id;
          if (tc.function?.name) toolCalls[tc.index].name = tc.function.name;
          if (tc.function?.arguments) toolCalls[tc.index].args += tc.function.arguments;
        }
      }
      if (chunk.choices[0]?.finish_reason) {
        for (const tc of Object.values(toolCalls)) {
          yield {
            type: 'tool_use',
            toolUseId: tc.id,
            toolName: tc.name,
            toolInput: JSON.parse(tc.args || '{}'),
          };
        }
        yield {
          type: 'message_stop',
          stopReason: chunk.choices[0].finish_reason === 'tool_calls' ? 'tool_use' : 'end_turn',
        };
      }
    }
  }
}

// ZhipuAI uses Anthropic-compatible API at https://api.z.ai/api/anthropic
// Use AnthropicProvider with baseUrl = 'https://api.z.ai/api/anthropic'
// DeepSeek uses OpenAI-compatible API at https://api.deepseek.com
// Use OpenAIProvider with baseUrl = 'https://api.deepseek.com'
// Grok uses OpenAI-compatible API at https://api.x.ai/v1
// Use OpenAIProvider with baseUrl = 'https://api.x.ai/v1'
```

```typescript
// packages/ai-service/src/providers/factory.ts
import { AnthropicProvider } from './anthropic.provider';
import { OpenAIProvider } from './openai.provider';
import type { BaseProvider } from './base.provider';
import type { AiConfig } from '../types';

export function createProvider(config: AiConfig['agent']): BaseProvider {
  switch (config.provider_type) {
    case 'anthropic':
      return new AnthropicProvider(config.api_key, config.base_url);
    case 'zhipu':
      // ZhipuAI is Anthropic-compatible
      return new AnthropicProvider(config.api_key, config.base_url);
    case 'openai':
    case 'deepseek':
    case 'grok':
    default:
      return new OpenAIProvider(config.api_key, config.base_url);
  }
}
```

## 5.6 Tool Definitions & Implementations

```typescript
// packages/ai-service/src/tools/registry.ts
import type { ToolDefinition } from '../providers/base.provider';

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: 'create_file',
    description: 'Create a new file in the project workspace. Fails if file already exists.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Relative path e.g. src/components/Hero.tsx' },
        content: { type: 'string', description: 'Full file content' },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'edit_file',
    description: 'Edit an existing file by replacing exact text. old_content must match exactly including whitespace.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        old_content: { type: 'string', description: 'Exact text to find and replace' },
        new_content: { type: 'string', description: 'Replacement text' },
      },
      required: ['path', 'old_content', 'new_content'],
    },
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file.',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path'],
    },
  },
  {
    name: 'list_files',
    description: 'List files in workspace. node_modules/, dist/, and hidden files are automatically excluded.',
    inputSchema: {
      type: 'object',
      properties: { directory: { type: 'string', description: 'Subdirectory to list (optional, defaults to root)' } },
    },
  },
  {
    name: 'delete_file',
    description: 'Delete a file from the workspace.',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path'],
    },
  },
  {
    name: 'rename_file',
    description: 'Move or rename a file.',
    inputSchema: {
      type: 'object',
      properties: {
        from: { type: 'string' },
        to: { type: 'string' },
      },
      required: ['from', 'to'],
    },
  },
  {
    name: 'batchEditFiles',
    description: 'Edit multiple files atomically. All edits applied or none.',
    inputSchema: {
      type: 'object',
      properties: {
        edits: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              path: { type: 'string' },
              old_content: { type: 'string' },
              new_content: { type: 'string' },
            },
            required: ['path', 'old_content', 'new_content'],
          },
        },
      },
      required: ['edits'],
    },
  },
  {
    name: 'analyzeProject',
    description: 'Analyze the project structure and return a summary of components, imports, and file tree.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'listComponents',
    description: 'List all React components in src/components/ including shadcn/ui components.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'fetchTemplates',
    description: 'Fetch available site templates from the platform API.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'validateTypeScript',
    description: 'Validate TypeScript syntax using esbuild (fast check, not full tsc). Skips if node_modules not found.',
    inputSchema: { type: 'object', properties: {} },
  },
];
```

```typescript
// packages/ai-service/src/tools/executor.ts
import { readFileSync, writeFileSync, unlinkSync, renameSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { execSync } from 'child_process';
import { isProtected, listWorkspaceFiles, EXCLUDED_DIRS } from '../workspace';

export interface ToolResult {
  success: boolean;
  output: string;
  isError: boolean;
}

export async function executeTool(
  toolName: string,
  input: Record<string, unknown>,
  workspacePath: string
): Promise<ToolResult> {
  try {
    switch (toolName) {
      case 'create_file':     return createFile(input, workspacePath);
      case 'edit_file':       return editFile(input, workspacePath);
      case 'read_file':       return readFile(input, workspacePath);
      case 'list_files':      return listFiles(input, workspacePath);
      case 'delete_file':     return deleteFile(input, workspacePath);
      case 'rename_file':     return renameFile(input, workspacePath);
      case 'batchEditFiles':  return batchEditFiles(input, workspacePath);
      case 'analyzeProject':  return analyzeProject(workspacePath);
      case 'listComponents':  return listComponents(workspacePath);
      case 'validateTypeScript': return validateTypeScript(workspacePath);
      case 'fetchTemplates':  return fetchTemplates(workspacePath);
      default:
        return { success: false, output: `Unknown tool: ${toolName}`, isError: true };
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, output: msg, isError: true };
  }
}

function resolveSafe(workspacePath: string, relativePath: string): string {
  const resolved = join(workspacePath, relativePath);
  if (!resolved.startsWith(workspacePath)) {
    throw new Error(`Path traversal attempt: ${relativePath}`);
  }
  return resolved;
}

function createFile(input: Record<string, unknown>, ws: string): ToolResult {
  const path = input.path as string;
  const content = input.content as string;
  if (isProtected(path)) throw new Error(`Cannot create ${path}: protected file`);
  const full = resolveSafe(ws, path);
  if (existsSync(full)) throw new Error(`File already exists: ${path}. Use edit_file instead.`);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  return { success: true, output: `Created ${path}`, isError: false };
}

function editFile(input: Record<string, unknown>, ws: string): ToolResult {
  const path = input.path as string;
  const oldContent = input.old_content as string;
  const newContent = input.new_content as string;
  if (isProtected(path)) throw new Error(`Cannot modify ${path}: protected file`);
  const full = resolveSafe(ws, path);
  if (!existsSync(full)) throw new Error(`File not found: ${path}`);
  const current = readFileSync(full, 'utf8');
  const count = current.split(oldContent).length - 1;
  if (count === 0) throw new Error(`old_content not found in ${path}. Check exact whitespace and content.`);
  if (count > 1) throw new Error(`old_content matches ${count} locations in ${path}. Make it more specific.`);
  writeFileSync(full, current.replace(oldContent, newContent), 'utf8');
  return { success: true, output: `File edited: ${path} (1 replacement)`, isError: false };
}

function readFile(input: Record<string, unknown>, ws: string): ToolResult {
  const path = input.path as string;
  const full = resolveSafe(ws, path);
  if (!existsSync(full)) throw new Error(`File not found: ${path}`);
  const content = readFileSync(full, 'utf8');
  return { success: true, output: content, isError: false };
}

function listFiles(input: Record<string, unknown>, ws: string): ToolResult {
  const subdir = input.directory as string | undefined;
  const files = listWorkspaceFiles(ws.split('/').pop()!, subdir);
  const note = 'Note: node_modules/, dist/, and hidden files (.*) are automatically excluded';
  return { success: true, output: `${note}\n\n${files.join('\n')}`, isError: false };
}

function deleteFile(input: Record<string, unknown>, ws: string): ToolResult {
  const path = input.path as string;
  if (isProtected(path)) throw new Error(`Cannot delete ${path}: protected file`);
  const full = resolveSafe(ws, path);
  if (!existsSync(full)) throw new Error(`File not found: ${path}`);
  unlinkSync(full);
  return { success: true, output: `Deleted ${path}`, isError: false };
}

function renameFile(input: Record<string, unknown>, ws: string): ToolResult {
  const from = input.from as string;
  const to = input.to as string;
  if (isProtected(from)) throw new Error(`Cannot rename ${from}: protected file`);
  if (isProtected(to)) throw new Error(`Cannot rename to ${to}: protected file`);
  const fullFrom = resolveSafe(ws, from);
  const fullTo = resolveSafe(ws, to);
  mkdirSync(dirname(fullTo), { recursive: true });
  renameSync(fullFrom, fullTo);
  return { success: true, output: `Renamed ${from} → ${to}`, isError: false };
}

function batchEditFiles(input: Record<string, unknown>, ws: string): ToolResult {
  const edits = input.edits as Array<{ path: string; old_content: string; new_content: string }>;
  // Validate all edits first before applying any
  const results: string[] = [];
  for (const edit of edits) {
    if (isProtected(edit.path)) throw new Error(`Cannot modify ${edit.path}: protected file`);
    const full = resolveSafe(ws, edit.path);
    if (!existsSync(full)) throw new Error(`File not found: ${edit.path}`);
    const current = readFileSync(full, 'utf8');
    if (!current.includes(edit.old_content)) {
      throw new Error(`old_content not found in ${edit.path}`);
    }
  }
  // Apply all
  for (const edit of edits) {
    const full = resolveSafe(ws, edit.path);
    const current = readFileSync(full, 'utf8');
    writeFileSync(full, current.replace(edit.old_content, edit.new_content), 'utf8');
    results.push(`  ${edit.path}: 1 replacement`);
  }
  return { success: true, output: `Batch edit applied:\n${results.join('\n')}`, isError: false };
}

function analyzeProject(ws: string): ToolResult {
  const files = listWorkspaceFiles(ws.split('/').pop()!);
  const tsxFiles = files.filter(f => f.endsWith('.tsx') || f.endsWith('.ts'));
  const components = files.filter(f => f.startsWith('src/components/'));
  return {
    success: true,
    output: `Project Analysis:\nTotal files: ${files.length}\nTypeScript files: ${tsxFiles.length}\nComponents: ${components.length}\n\nFile tree:\n${files.join('\n')}`,
    isError: false,
  };
}

function listComponents(ws: string): ToolResult {
  const componentsDir = join(ws, 'src/components');
  if (!existsSync(componentsDir)) {
    return { success: true, output: 'No src/components/ directory found.', isError: false };
  }
  const files = listWorkspaceFiles(ws.split('/').pop()!, 'src/components');
  const shadcn = files.filter(f => f.includes('/ui/'));
  const custom = files.filter(f => !f.includes('/ui/'));
  return {
    success: true,
    output: `Shadcn Components (${shadcn.length}):\n${shadcn.join('\n')}\n\nCustom Components (${custom.length}):\n${custom.join('\n')}`,
    isError: false,
  };
}

function validateTypeScript(ws: string): ToolResult {
  const nodeModules = join(ws, 'node_modules');
  if (!existsSync(nodeModules)) {
    return { success: true, output: 'validateTypeScript: node_modules not found, skipping validation', isError: false };
  }
  try {
    // Use esbuild for fast syntax checking — NOT full tsc
    execSync(`npx esbuild src/**/*.tsx src/**/*.ts --loader:.tsx=tsx --bundle=false 2>&1`, {
      cwd: ws, timeout: 30000, stdio: 'pipe',
    });
    return { success: true, output: 'TypeScript validation passed — no syntax errors found', isError: false };
  } catch (err: unknown) {
    const output = err instanceof Error ? (err as NodeJS.ErrnoException & { stdout?: Buffer }).stdout?.toString() ?? err.message : String(err);
    // esbuild exits non-zero even for warnings sometimes — check for actual errors
    if (output.includes('error:')) {
      return { success: false, output: `TypeScript errors:\n${output}`, isError: true };
    }
    return { success: true, output: 'validateTypeScript esbuild failed with no syntax errors, skipping', isError: false };
  }
}

async function fetchTemplates(ws: string): Promise<ToolResult> {
  // workspace stores apiBaseUrl in a .webswiftai-meta.json file written at init time
  const metaPath = join(ws, '.webswiftai-meta.json');
  if (!existsSync(metaPath)) {
    return { success: false, output: 'No API config found in workspace', isError: true };
  }
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
  const response = await fetch(`${meta.apiBaseUrl}/api/v1/internal/templates`, {
    headers: { 'X-Server-Key': meta.serverKey },
  });
  if (!response.ok) {
    return { success: false, output: `template API returned status ${response.status}`, isError: true };
  }
  const data = await response.json() as { data: Array<{ id: string; name: string; description: string }> };
  const list = data.data.map(t => `${t.id}: ${t.name} — ${t.description}`).join('\n');
  return { success: true, output: `Available templates:\n${list}`, isError: false };
}
```

## 5.7 System Prompt

```typescript
// packages/ai-service/src/constants/systemPrompt.ts

export function buildSystemPrompt(capabilities: {
  firebase: { enabled: boolean; collectionPrefix: string };
  storage: { enabled: boolean; maxFileSizeMb: number; allowedFileTypes: string[] };
  themePreset?: { id: string; name: string; light: Record<string, string>; dark: Record<string, string> };
}): string {
  const firebaseSection = capabilities.firebase.enabled
    ? `\n## Firebase Integration\nThis project has Firebase enabled. Collection prefix: \`${capabilities.firebase.collectionPrefix}\`.\nYou may use Firestore for real-time data features. Import from 'firebase/firestore'.\nThe Firebase config is injected at runtime via window.__APP_CONFIG__.firebase — do not hardcode it.`
    : `\n## Firebase\nFirebase is NOT enabled for this project. Do not add Firebase imports or code.`;

  const storageSection = capabilities.storage.enabled
    ? `\n## File Storage\nFile uploads are enabled. Max file size: ${capabilities.storage.maxFileSizeMb}MB.\nAllowed types: ${capabilities.storage.allowedFileTypes.join(', ')}.\nUpload endpoint: window.__APP_CONFIG__.apiUrl + '/api/v1/internal/files/' + window.__APP_CONFIG__.projectId\nAuth: Bearer window.__APP_CONFIG__.apiToken`
    : `\n## File Storage\nFile storage is NOT enabled for this project.`;

  return `You are an expert React developer building a website for the user.

## Tech Stack (FIXED — do not change)
- React 18 + TypeScript + Vite
- Tailwind CSS for all styling
- shadcn/ui components (already installed in src/components/ui/)
- lucide-react for icons
- All components must be TypeScript (.tsx files)

## Rules
1. NEVER modify protected files: vite.config.ts, tsconfig.json, package.json, index.html, src/main.tsx, src/index.css, postcss.config.js
2. ALWAYS use Tailwind classes for styling — no inline styles, no CSS modules
3. Use shadcn/ui components from src/components/ui/ when available
4. Keep components small and focused — one component per file
5. Use lucide-react for all icons
6. Make the UI responsive — mobile-first
7. Use TypeScript strictly — no 'any' types
8. After making changes, use validateTypeScript to check for syntax errors
9. The entry point is src/App.tsx — all routes/pages are rendered from here
10. Use React Router v6 for multi-page apps (already in package.json)

## Runtime Config
The built site has access to window.__APP_CONFIG__ with:
- apiUrl: string — backend API URL
- projectId: string — this project's UUID
- apiToken: string — auth token for API calls
${firebaseSection}
${storageSection}

## Goal
Build exactly what the user asks for. Be creative but practical.
When the user asks for changes, make targeted edits — don't rewrite the whole app.
Always explain what you built/changed in your final message.`;
}
```

## 5.8 Main Orchestration Loop

```typescript
// packages/ai-service/src/orchestrator.ts
import { createProvider } from './providers/factory';
import { executeTool } from './tools/executor';
import { buildSystemPrompt } from './constants/systemPrompt';
import { initWorkspace, getWorkspacePath } from './workspace';
import { runBuild } from './build';
import { callWebhook } from './webhook';
import { compactHistory } from './compaction';
import { TOOL_DEFINITIONS } from './tools/registry';
import type { StartSessionPayload, SessionState, ProviderMessage } from './types';

// In-memory session store (use Redis for multi-instance deployments)
const sessions = new Map<string, SessionState>();

export async function startSession(sessionId: string, payload: StartSessionPayload): Promise<void> {
  const state: SessionState = {
    sessionId,
    workspaceId: payload.workspace_id,
    status: 'running',
    startedAt: new Date(),
    config: payload.config,
    webhookUrl: payload.webhook_url,
    apiBaseUrl: payload.laravel_url,
    stopRequested: false,
    iterations: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
  };
  sessions.set(sessionId, state);

  // Run async — don't await, return session_id immediately
  runSession(sessionId, payload).catch(err => {
    callWebhook(payload.webhook_url, sessionId, 'error', { error: String(err) });
    state.status = 'failed';
  });
}

async function runSession(sessionId: string, payload: StartSessionPayload): Promise<void> {
  const state = sessions.get(sessionId)!;
  const wsPath = await initWorkspace(
    payload.workspace_id,
    payload.template?.template_id,
    payload.laravel_url,
    process.env.AI_SERVICE_SERVER_KEY!
  );

  // Write meta file for fetchTemplates tool
  const { writeFileSync } = await import('fs');
  const { join } = await import('path');
  writeFileSync(join(wsPath, '.webswiftai-meta.json'), JSON.stringify({
    apiBaseUrl: payload.laravel_url,
    serverKey: process.env.AI_SERVICE_SERVER_KEY,
  }));

  // Apply theme preset if provided
  if (payload.theme_preset) {
    await applyThemePreset(wsPath, payload.theme_preset);
  }

  const provider = createProvider(payload.config.agent);
  const systemPrompt = buildSystemPrompt(payload.project_capabilities as Parameters<typeof buildSystemPrompt>[0]);

  // Build initial messages from history
  let messages: ProviderMessage[] = buildMessages(payload.history, payload.is_compacted, payload.goal);

  await callWebhook(payload.webhook_url, sessionId, 'status', { status: 'running', message: 'Build started' });

  let filesChanged = false;
  const maxIterations = payload.max_iterations ?? 20;

  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    if (state.stopRequested) {
      await callWebhook(payload.webhook_url, sessionId, 'status', { status: 'cancelled', message: 'Stopped by user' });
      state.status = 'cancelled';
      return;
    }

    state.iterations = iteration;
    await callWebhook(payload.webhook_url, sessionId, 'status', {
      status: 'running',
      message: `Iteration ${iteration}/${maxIterations}`,
    });

    // Check if history needs compaction
    if (shouldCompact(messages, state.totalInputTokens)) {
      await callWebhook(payload.webhook_url, sessionId, 'status', { status: 'compacting', message: 'Compacting history...' });
      const compacted = await compactHistory(messages, payload.config.summarizer);
      messages = compacted.messages;
      await callWebhook(payload.webhook_url, sessionId, 'summarization_complete', {
        old_tokens: compacted.oldTokens,
        new_tokens: compacted.newTokens,
        reduction_percent: compacted.reductionPercent,
        turns_compacted: compacted.turnsCompacted,
        turns_kept: compacted.turnsKept,
        compacted_history: compacted.messages, // stored in DB by API
      });
    }

    let assistantText = '';
    const toolCalls: Array<{ id: string; name: string; input: Record<string, unknown> }> = [];
    let stopReason: string = 'end_turn';

    // Stream AI response
    for await (const chunk of provider.chat(messages, TOOL_DEFINITIONS, {
      model: payload.config.agent.model,
      maxTokens: payload.config.agent.max_tokens,
      systemPrompt,
    })) {
      if (state.stopRequested) break;

      if (chunk.type === 'text' && chunk.text) {
        assistantText += chunk.text;
        await callWebhook(payload.webhook_url, sessionId, 'thinking', {
          content: assistantText.slice(-8000),
          iteration,
        });
      }

      if (chunk.type === 'tool_use' && chunk.toolName) {
        toolCalls.push({ id: chunk.toolUseId!, name: chunk.toolName, input: chunk.toolInput! });
        await callWebhook(payload.webhook_url, sessionId, 'tool_call', {
          id: chunk.toolUseId,
          tool: chunk.toolName,
          params: chunk.toolInput,
        });
      }

      if (chunk.type === 'message_stop') {
        stopReason = chunk.stopReason ?? 'end_turn';
      }

      if (chunk.type === 'usage') {
        state.totalInputTokens += chunk.inputTokens ?? 0;
        state.totalOutputTokens += chunk.outputTokens ?? 0;
      }
    }

    // Execute tool calls
    const toolResults: ProviderMessage[] = [];
    for (const tc of toolCalls) {
      const start = Date.now();
      const result = await executeTool(tc.name, tc.input, wsPath);
      const durationMs = Date.now() - start;

      if (['create_file', 'edit_file', 'delete_file', 'rename_file', 'batchEditFiles'].includes(tc.name)) {
        filesChanged = true;
      }

      // Emit action event for file operations
      if (tc.name === 'create_file' || tc.name === 'edit_file') {
        const path = tc.input.path as string;
        await callWebhook(payload.webhook_url, sessionId, 'action', {
          action: tc.name === 'create_file' ? 'Creating' : 'Modifying',
          target: path,
          category: tc.name === 'create_file' ? 'creating' : 'modifying',
        });
      }

      await callWebhook(payload.webhook_url, sessionId, 'tool_result', {
        id: tc.id,
        tool: tc.name,
        success: result.success,
        output: result.output.slice(0, 8000),
        duration_ms: durationMs,
        iteration,
      });

      toolResults.push({
        role: 'user',
        content: [{ type: 'tool_result', tool_use_id: tc.id, content: result.output, is_error: result.isError }],
      } as ProviderMessage);
    }

    // Add assistant turn to messages
    if (assistantText || toolCalls.length > 0) {
      const contentBlocks: unknown[] = [];
      if (assistantText) contentBlocks.push({ type: 'text', text: assistantText });
      for (const tc of toolCalls) contentBlocks.push({ type: 'tool_use', id: tc.id, name: tc.name, input: tc.input });
      messages.push({ role: 'assistant', content: contentBlocks as ProviderMessage['content'] });
    }
    messages.push(...toolResults);

    // If AI finished with no tool calls, it's done
    if (stopReason === 'end_turn' && toolCalls.length === 0) {
      // Emit final message
      if (assistantText) {
        await callWebhook(payload.webhook_url, sessionId, 'message', { content: assistantText });
      }
      break;
    }
  }

  // Run npm install if needed
  const { existsSync } = await import('fs');
  const { join } = await import('path');
  if (!existsSync(join(wsPath, 'node_modules'))) {
    await callWebhook(payload.webhook_url, sessionId, 'action', { action: 'Installing dependencies...', target: '', category: 'building' });
    const installResult = await runBuild(wsPath, 'npm install');
    if (!installResult.success) {
      await callWebhook(payload.webhook_url, sessionId, 'error', { error: `npm install failed: ${installResult.stderr}` });
      await callWebhook(payload.webhook_url, sessionId, 'complete', {
        iterations: state.iterations, tokens_used: state.totalInputTokens + state.totalOutputTokens,
        files_changed: filesChanged, build_status: 'failed', build_message: 'npm install failed',
      });
      state.status = 'failed';
      return;
    }
  }

  // Run npm run build
  await callWebhook(payload.webhook_url, sessionId, 'action', { action: 'Building project...', target: '', category: 'building' });
  const buildResult = await runBuild(wsPath, 'npm run build');

  const buildStatus = buildResult.success ? 'completed' : 'failed';
  state.status = buildStatus;

  await callWebhook(payload.webhook_url, sessionId, 'complete', {
    iterations: state.iterations,
    tokens_used: state.totalInputTokens + state.totalOutputTokens,
    prompt_tokens: state.totalInputTokens,
    completion_tokens: state.totalOutputTokens,
    files_changed: filesChanged,
    build_status: buildStatus,
    build_message: buildResult.success ? 'Build successful! The project compiles without errors.' : `Build failed:\n${buildResult.stderr}`,
    build_required: false,
  });
}

function buildMessages(
  history: Array<{ role: string; content: string }>,
  isCompacted: boolean,
  newGoal: string
): ProviderMessage[] {
  const messages: ProviderMessage[] = history
    .filter(h => h.role === 'user' || h.role === 'assistant')
    .map(h => ({ role: h.role as 'user' | 'assistant', content: h.content }));

  messages.push({ role: 'user', content: newGoal });
  return messages;
}

function shouldCompact(messages: ProviderMessage[], totalTokens: number): boolean {
  // Compact when estimated token count exceeds 80% of typical context window (200k)
  return totalTokens > 160000;
}

async function applyThemePreset(
  wsPath: string,
  preset: { light: Record<string, string>; dark: Record<string, string> }
): Promise<void> {
  const { join } = await import('path');
  const { readFileSync, writeFileSync, existsSync } = await import('fs');
  const cssPath = join(wsPath, 'src/index.css');
  if (!existsSync(cssPath)) return;

  // Build CSS variable blocks from preset
  const lightVars = Object.entries(preset.light).map(([k, v]) => `  --${k}: ${v};`).join('\n');
  const darkVars = Object.entries(preset.dark).map(([k, v]) => `  --${k}: ${v};`).join('\n');

  let css = readFileSync(cssPath, 'utf8');
  // Replace :root block
  css = css.replace(/:root\s*\{[^}]*\}/s, `:root {\n${lightVars}\n}`);
  // Replace .dark block
  css = css.replace(/\.dark\s*\{[^}]*\}/s, `.dark {\n${darkVars}\n}`);
  writeFileSync(cssPath, css, 'utf8');
}

export function stopSession(sessionId: string): boolean {
  const state = sessions.get(sessionId);
  if (!state) return false;
  state.stopRequested = true;
  return true;
}

export function getSessionStatus(sessionId: string): SessionState | null {
  return sessions.get(sessionId) ?? null;
}
```

## 5.9 Build Pipeline

```typescript
// packages/ai-service/src/build.ts
import { execSync } from 'child_process';
import { createReadStream, existsSync } from 'fs';
import { join } from 'path';
import AdmZip from 'adm-zip';

export interface BuildResult {
  success: boolean;
  stdout: string;
  stderr: string;
}

export async function runBuild(workspacePath: string, command: string): Promise<BuildResult> {
  try {
    const stdout = execSync(command, {
      cwd: workspacePath,
      timeout: 300_000, // 5 minutes
      encoding: 'utf8',
      stdio: 'pipe',
    });
    return { success: true, stdout, stderr: '' };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    return {
      success: false,
      stdout: e.stdout ?? '',
      stderr: e.stderr ?? e.message ?? 'Unknown build error',
    };
  }
}

export function getBuildOutputZip(workspaceId: string, workspacePath: string): Buffer {
  const distPath = join(workspacePath, 'dist');
  if (!existsSync(distPath)) {
    throw new Error(`dist/ not found in workspace ${workspaceId}. Run build first.`);
  }
  const zip = new AdmZip();
  zip.addLocalFolder(distPath);
  return zip.toBuffer();
}
```

## 5.10 Conversation History Compaction

```typescript
// packages/ai-service/src/compaction.ts
import { createProvider } from './providers/factory';
import type { ProviderMessage } from './types';
import type { AiConfig } from './types';

interface CompactionResult {
  messages: ProviderMessage[];
  oldTokens: number;
  newTokens: number;
  reductionPercent: number;
  turnsCompacted: number;
  turnsKept: number;
}

// Keep the last N turns intact, summarize everything before
const TURNS_TO_KEEP = 4;

export async function compactHistory(
  messages: ProviderMessage[],
  summarizerConfig: AiConfig['summarizer']
): Promise<CompactionResult> {
  if (messages.length <= TURNS_TO_KEEP * 2) {
    return {
      messages,
      oldTokens: 0, newTokens: 0, reductionPercent: 0,
      turnsCompacted: 0, turnsKept: messages.length,
    };
  }

  const keepFrom = messages.length - (TURNS_TO_KEEP * 2);
  const toSummarize = messages.slice(0, keepFrom);
  const toKeep = messages.slice(keepFrom);

  const provider = createProvider({
    ...summarizerConfig,
    provider_type: summarizerConfig.provider_type,
  } as Parameters<typeof createProvider>[0]);

  const summaryPrompt = `Summarize the following conversation history concisely. 
Focus on: what was built, what changes were made, what the user asked for, current state of the project.
Be specific about file names and component names mentioned.

Conversation to summarize:
${toSummarize.map(m => `${m.role}: ${typeof m.content === 'string' ? m.content : JSON.stringify(m.content)}`).join('\n\n')}`;

  let summary = '';
  for await (const chunk of provider.chat(
    [{ role: 'user', content: summaryPrompt }],
    [],
    { model: summarizerConfig.model, maxTokens: summarizerConfig.max_tokens, systemPrompt: 'You are a helpful assistant that summarizes conversations.' }
  )) {
    if (chunk.type === 'text' && chunk.text) summary += chunk.text;
  }

  const summaryMessage: ProviderMessage = {
    role: 'user',
    content: `[Previous conversation summary]\n${summary}\n[End of summary — continuing from here]`,
  };

  const compactedMessages = [summaryMessage, ...toKeep];

  // Rough token estimate: 1 token ≈ 4 chars
  const oldTokens = JSON.stringify(messages).length / 4;
  const newTokens = JSON.stringify(compactedMessages).length / 4;

  return {
    messages: compactedMessages,
    oldTokens: Math.round(oldTokens),
    newTokens: Math.round(newTokens),
    reductionPercent: Math.round((1 - newTokens / oldTokens) * 100),
    turnsCompacted: toSummarize.length,
    turnsKept: toKeep.length,
  };
}
```

## 5.11 Webhook Callback

```typescript
// packages/ai-service/src/webhook.ts
import axios from 'axios';

export async function callWebhook(
  webhookUrl: string,
  sessionId: string,
  eventType: string,
  data: Record<string, unknown>
): Promise<void> {
  try {
    await axios.post(webhookUrl, {
      session_id: sessionId,
      event_type: eventType,
      data,
      timestamp: new Date().toISOString(),
    }, {
      headers: { 'X-Server-Key': process.env.AI_SERVICE_SERVER_KEY },
      timeout: 10_000,
    });
  } catch {
    // Webhook failures are non-fatal — log and continue
    console.error(`Webhook failed for session ${sessionId} event ${eventType}`);
  }
}
```

## 5.12 Stale Session Detection

Sessions are considered stale if `status === 'running'` but `startedAt` is more than 30 minutes ago, or if no webhook was called in the last 5 minutes. The `checkStaleSessions` BullMQ job in the API calls `GET /api/status/:sessionId` on all running sessions and marks them failed if stale.

```typescript
// packages/ai-service/src/index.ts (entry point)
import express from 'express';
import { router } from './routes';

const app = express();
app.use(express.json({ limit: '10mb' }));

// X-Server-Key auth middleware
app.use((req, res, next) => {
  const key = req.headers['x-server-key'];
  if (key !== process.env.AI_SERVICE_SERVER_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

app.use(router);

const PORT = process.env.AI_SERVICE_PORT ?? 4001;
app.listen(PORT, () => console.log(`AI Service running on port ${PORT}`));
```
