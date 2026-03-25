# DOCUMENT 8 — FRONTEND SPEC (Next.js 15)

## 8.1 Layout Architecture

```typescript
// apps/web/app/layout.tsx — root layout
// Providers: SessionProvider (NextAuth), QueryClientProvider (TanStack), ThemeProvider, SocketProvider

// apps/web/app/(auth)/layout.tsx — centered card, no sidebar
// apps/web/app/(marketing)/layout.tsx — public nav + footer
// apps/web/app/dashboard/layout.tsx — sidebar + topbar, requires auth
// apps/web/app/admin/layout.tsx — admin sidebar, requires role=admin

// apps/web/middleware.ts — also checks GET /api/v1/system/status on each request;
// if maintenance=true and user is not admin, rewrites to /maintenance
```

## 8.2 Builder/Chat UI

The chat page at `dashboard/chat/[projectId]/page.tsx` is the product's core.

```typescript
// apps/web/app/dashboard/chat/[projectId]/page.tsx
'use client';
import { useBuilderChat } from '@/hooks/useBuilderChat';
import { useBuilderSocket } from '@/hooks/useBuilderSocket';
import { ChatPanel } from '@/components/builder/ChatPanel';
import { PreviewFrame } from '@/components/builder/PreviewFrame';

export default function ChatPage({ params }: { params: { projectId: string } }) {
  const { project, messages, sendMessage, stopBuild, isBuilding, sessionId } = useBuilderChat(params.projectId);
  useBuilderSocket(sessionId);

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="w-[360px] flex-shrink-0 border-r flex flex-col">
        <ChatPanel
          project={project}
          messages={messages}
          onSend={sendMessage}
          onStop={stopBuild}
          isBuilding={isBuilding}
        />
      </div>
      <div className="flex-1 flex flex-col">
        <PreviewFrame projectId={params.projectId} />
      </div>
    </div>
  );
}
```

```typescript
// apps/web/hooks/useBuilderChat.ts
import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useBuilderStore } from '@/stores/builder.store';

export function useBuilderChat(projectId: string) {
  const qc = useQueryClient();
  const { messages, addMessage, setStatus, status } = useBuilderStore();

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => apiClient.get(`/projects/${projectId}`),
  });

  const sendMutation = useMutation({
    mutationFn: (message: string) =>
      apiClient.post(`/projects/${projectId}/chat/message`, { message }),
    onSuccess: (data) => {
      // Socket.io events will drive the UI from here
      // data.sessionId is used by useBuilderSocket to join the room
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => apiClient.post(`/projects/${projectId}/build/stop`, {}),
  });

  return {
    project: project?.data,
    messages,
    sendMessage: sendMutation.mutate,
    stopBuild: stopMutation.mutate,
    isBuilding: status === 'running' || status === 'queued',
    sessionId: project?.data?.buildSessionId ?? null,
  };
}
```

## 8.3 Chat Message Components

```typescript
// apps/web/components/builder/ChatMessage.tsx
// Renders the correct component based on message type

import { ThinkingMessage } from './ThinkingMessage';
import { ToolCallMessage } from './ToolCallMessage';
import { AssistantMessage } from './AssistantMessage';
import { UserMessage } from './UserMessage';
import { ActionMessage } from './ActionMessage';
import { ErrorMessage } from './ErrorMessage';

export type BuilderEvent =
  | { type: 'thinking'; content: string; iteration: number }
  | { type: 'tool_call'; id: string; tool: string; params: object }
  | { type: 'tool_result'; id: string; tool: string; success: boolean; output: string }
  | { type: 'message'; content: string }
  | { type: 'action'; action: string; target: string; category?: string }
  | { type: 'error'; error: string }
  | { type: 'user'; content: string }
  | { type: 'summarization'; reductionPercent: number; turnsCompacted: number };

export function ChatMessage({ event }: { event: BuilderEvent }) {
  switch (event.type) {
    case 'thinking':     return <ThinkingMessage content={event.content} iteration={event.iteration} />;
    case 'tool_call':    return <ToolCallMessage tool={event.tool} params={event.params} />;
    case 'tool_result':  return <ToolCallMessage tool={event.tool} result={event.output} success={event.success} />;
    case 'message':      return <AssistantMessage content={event.content} />;
    case 'action':       return <ActionMessage action={event.action} target={event.target} />;
    case 'error':        return <ErrorMessage error={event.error} />;
    case 'user':         return <UserMessage content={event.content} />;
    case 'summarization': return (
      <div className="text-xs text-muted-foreground text-center py-1">
        History compacted — {event.reductionPercent}% reduction ({event.turnsCompacted} turns summarized)
      </div>
    );
  }
}
```

```typescript
// apps/web/components/builder/ThinkingMessage.tsx
'use client';
import { useState } from 'react';
import { ChevronDown, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ThinkingMessage({ content, iteration }: { content: string; iteration: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex gap-2 py-1">
      <Brain className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="flex-1">
        <button
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          Thinking (step {iteration})
          <ChevronDown className={cn('w-3 h-3 transition-transform', open && 'rotate-180')} />
        </button>
        {open && (
          <pre className="mt-1 text-xs text-muted-foreground whitespace-pre-wrap font-mono bg-muted/50 rounded p-2 max-h-48 overflow-y-auto">
            {content}
          </pre>
        )}
      </div>
    </div>
  );
}
```

```typescript
// apps/web/components/builder/ToolCallMessage.tsx
'use client';
import { useState } from 'react';
import { Wrench, CheckCircle, XCircle, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  tool: string;
  params?: object;
  result?: string;
  success?: boolean;
}

export function ToolCallMessage({ tool, params, result, success }: Props) {
  const [open, setOpen] = useState(false);
  const isResult = result !== undefined;

  return (
    <div className="flex gap-2 py-0.5">
      {isResult
        ? (success ? <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                   : <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />)
        : <Wrench className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
      }
      <div className="flex-1 min-w-0">
        <button
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-mono"
        >
          <span className="text-blue-600 dark:text-blue-400">{tool}</span>
          {params && !isResult && (
            <span className="text-muted-foreground truncate max-w-[200px]">
              {JSON.stringify(params).slice(0, 60)}
            </span>
          )}
          <ChevronDown className={cn('w-3 h-3 transition-transform flex-shrink-0', open && 'rotate-180')} />
        </button>
        {open && (
          <pre className="mt-1 text-xs font-mono bg-muted/50 rounded p-2 max-h-32 overflow-y-auto whitespace-pre-wrap">
            {isResult ? result : JSON.stringify(params, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
```

## 8.4 Preview Frame

```typescript
// apps/web/components/builder/PreviewFrame.tsx
'use client';
import { useState, useRef } from 'react';
import { Monitor, Tablet, Smartphone, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const VIEWPORTS = {
  desktop: 'w-full',
  tablet:  'w-[768px]',
  mobile:  'w-[375px]',
};

export function PreviewFrame({ projectId }: { projectId: string }) {
  const [viewport, setViewport] = useState<keyof typeof VIEWPORTS>('desktop');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewUrl = `/api/preview/${projectId}`;

  return (
    <div className="flex flex-col h-full bg-muted/30">
      <div className="flex items-center gap-2 px-4 py-2 border-b bg-background">
        <div className="flex gap-1">
          {(['desktop', 'tablet', 'mobile'] as const).map(v => (
            <Button key={v} variant={viewport === v ? 'secondary' : 'ghost'} size="icon" className="h-7 w-7"
              onClick={() => setViewport(v)}>
              {v === 'desktop' ? <Monitor className="w-4 h-4" /> :
               v === 'tablet'  ? <Tablet  className="w-4 h-4" /> :
                                 <Smartphone className="w-4 h-4" />}
            </Button>
          ))}
        </div>
        <Button variant="ghost" size="icon" className="h-7 w-7 ml-auto"
          onClick={() => iframeRef.current?.contentWindow?.location.reload()}>
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-auto flex justify-center p-4">
        <iframe
          ref={iframeRef}
          src={previewUrl}
          className={`${VIEWPORTS[viewport]} h-full border rounded-lg shadow-sm bg-white transition-all duration-200`}
          title="Project Preview"
        />
      </div>
    </div>
  );
}
```

## 8.5 Global State (Zustand)

```typescript
// apps/web/stores/builder.store.ts
import { create } from 'zustand';
import type { BuilderEvent } from '@/components/builder/ChatMessage';

type BuildStatus = 'idle' | 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

interface BuilderStore {
  status: BuildStatus;
  events: BuilderEvent[];
  sessionId: string | null;
  creditsUsed: number;
  setStatus: (status: BuildStatus) => void;
  setSessionId: (id: string | null) => void;
  addEvent: (event: BuilderEvent) => void;
  setComplete: (data: { buildStatus?: string; creditsUsed?: number }) => void;
  clearEvents: () => void;
}

export const useBuilderStore = create<BuilderStore>((set) => ({
  status: 'idle',
  events: [],
  sessionId: null,
  creditsUsed: 0,
  setStatus: (status) => set({ status }),
  setSessionId: (sessionId) => set({ sessionId }),
  addEvent: (event) => set((s) => ({ events: [...s.events, event] })),
  setComplete: (data) => set((s) => ({
    status: (data.buildStatus as BuildStatus) ?? 'completed',
    creditsUsed: s.creditsUsed + (data.creditsUsed ?? 0),
  })),
  clearEvents: () => set({ events: [], status: 'idle', sessionId: null }),
}));
```

## 8.6 API Client

```typescript
// apps/web/lib/api-client.ts
import { getSession } from 'next-auth/react';

const BASE = process.env.NEXT_PUBLIC_API_URL + '/api/v1';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const session = await getSession();
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    if (res.status === 401) {
      // Session expired — redirect to login with expired flag
      if (typeof window !== 'undefined') {
        window.location.href = '/login?expired=true';
      }
      throw new Error('Session expired');
    }
    const err = await res.json().catch(() => ({ error: { message: res.statusText } }));
    throw new Error(err.error?.message ?? 'Request failed');
  }
  return res.json();
}

export const apiClient = {
  get:    <T>(path: string)                  => request<T>('GET',    path),
  post:   <T>(path: string, body: unknown)   => request<T>('POST',   path, body),
  put:    <T>(path: string, body: unknown)   => request<T>('PUT',    path, body),
  delete: <T>(path: string)                  => request<T>('DELETE', path),
};
```

## 8.7 Admin Pages

Each admin page follows the same pattern: server component fetches initial data, client DataTable handles pagination/search.

```typescript
// apps/web/components/admin/DataTable.tsx
// Generic TanStack Table wrapper with:
// - Column definitions passed as props
// - Server-side pagination (page, perPage query params)
// - Search input with debounce
// - Row actions dropdown (edit, delete, custom actions)
// - Bulk selection checkbox
// Uses shadcn/ui Table, Input, Button, DropdownMenu components
```

Admin pages to implement (all under `app/admin/`):
- `page.tsx` — stats cards (users, MRR, builds today) + recent activity table
- `users/page.tsx` — DataTable with suspend/activate/impersonate/adjust-credits actions
- `plans/page.tsx` — plan cards with drag-to-reorder, feature toggle list
- `ai-providers/page.tsx` — provider cards with test-connection button
- `ai-builders/page.tsx` — builder config CRUD
- `subscriptions/page.tsx` — DataTable with extend/cancel actions
- `transactions/page.tsx` — DataTable with approve/reject for bank transfers
- `plugins/page.tsx` — plugin cards with activate/config modal
- `templates/page.tsx` — template grid with plan assignment
- `languages/page.tsx` — language table with translation editor
- `referrals/page.tsx` — stats + referral list
- `cronjobs/page.tsx` — cron job list with log viewer
- `settings/page.tsx` — tabbed settings (General, Email, AI, Billing, Auth, Domains, GDPR, Referral, Integrations)

## 8.8 Subdomain Routing (Published Sites)

```typescript
// apps/web/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const host = req.headers.get('host') ?? '';
  const primaryDomain = process.env.PRIMARY_DOMAIN ?? 'localhost';

  // Check if this is a subdomain request
  const subdomain = host.replace(`.${primaryDomain}`, '');
  if (subdomain && subdomain !== host && subdomain !== 'www') {
    // Rewrite to /p/[subdomain]/[...path]
    const url = req.nextUrl.clone();
    url.pathname = `/p/${subdomain}${url.pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

```typescript
// apps/web/app/p/[subdomain]/[...path]/page.tsx
// Fetches the built project files from R2/storage and serves them
// Injects __APP_CONFIG__ script tag
// For SPA routing: serves index.html for all paths under the subdomain
```
