/**
 * In-memory fallback store used when Convex (NEXT_PUBLIC_CONVEX_URL) is not configured.
 * Allows creating, editing, loading, and deleting workflows out of the box.
 */

import { listTemplates, getTemplate } from '@/lib/workflow/templates';

interface MemoryStore {
  workflows: Map<string, any>;
  templates: Map<string, any>;
  apiKeys: Map<string, any>;
  userLLMKeys: Map<string, any>;
  mcpServers: Map<string, any>;
  approvals: Map<string, any>;
  initialized: boolean;
}

const globalForStore = globalThis as unknown as {
  __openAgentMemoryStore?: MemoryStore;
};

function getStore(): MemoryStore {
  if (!globalForStore.__openAgentMemoryStore) {
    globalForStore.__openAgentMemoryStore = {
      workflows: new Map(),
      templates: new Map(),
      apiKeys: new Map(),
      userLLMKeys: new Map(),
      mcpServers: new Map(),
      approvals: new Map(),
      initialized: false,
    };
  }

  const store = globalForStore.__openAgentMemoryStore;
  if (!store.initialized) {
    store.initialized = true;
    try {
      const templateList = listTemplates();
      for (const info of templateList) {
        const tpl = getTemplate(info.id);
        if (tpl) {
          const now = new Date().toISOString();
          store.templates.set(tpl.id, {
            _id: tpl.id,
            customId: tpl.id,
            name: tpl.name,
            description: tpl.description,
            category: tpl.category,
            tags: tpl.tags,
            difficulty: tpl.difficulty,
            estimatedTime: tpl.estimatedTime,
            nodes: tpl.nodes,
            edges: tpl.edges,
            isTemplate: true,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    } catch {
      // Ignore template preload failures
    }
  }

  return store;
}

function getFunctionName(fnRef: any): string {
  if (!fnRef) return '';
  if (typeof fnRef === 'string') return fnRef;
  // Convex function references store their name via Symbol.for('functionName')
  try {
    const sym = Symbol.for('functionName');
    if (fnRef[sym]) return String(fnRef[sym]);
  } catch {
    // ignore
  }
  return String(fnRef);
}

export function createMemoryConvexClient() {
  return {
    async query(fnRef: any, args: any = {}) {
      const store = getStore();
      const name = getFunctionName(fnRef);

      if (name.includes('listWorkflows')) {
        return Array.from(store.workflows.values());
      }
      if (name.includes('getWorkflowByCustomId')) {
        const cid = args?.customId;
        return store.workflows.get(cid) || store.templates.get(cid) || null;
      }
      if (name.includes('getWorkflow')) {
        const id = args?.id;
        return store.workflows.get(id) || store.templates.get(id) || null;
      }
      if (name.includes('getTemplateByCustomId')) {
        const cid = args?.customId;
        return store.templates.get(cid) || null;
      }
      if (name.includes('apiKeys:list')) {
        return Array.from(store.apiKeys.values());
      }
      if (name.includes('userLLMKeys:getUserLLMKeys')) {
        return Array.from(store.userLLMKeys.values());
      }
      if (name.includes('userLLMKeys:getActiveKey')) {
        return Array.from(store.userLLMKeys.values()).find(
          (k) => k.provider === args?.provider && k.isActive
        ) || null;
      }
      if (name.includes('mcpServers:getEnabledMCPs')) {
        return Array.from(store.mcpServers.values()).filter((s) => s.enabled);
      }
      if (name.includes('mcpServers:listUserMCPs')) {
        return Array.from(store.mcpServers.values());
      }
      if (name.includes('mcpServers:getMCPServersByIds')) {
        const ids: string[] = args?.ids || [];
        return ids.map((id) => store.mcpServers.get(id)).filter(Boolean);
      }
      if (name.includes('mcpServers:getMCPServer')) {
        return store.mcpServers.get(args?.id) || null;
      }
      if (name.includes('approvals:watchStatus')) {
        const approval = store.approvals.get(args?.approvalId);
        return approval ? { status: approval.status, approval } : { status: 'not_found', approval: null };
      }
      if (name.includes('approvals:listPending')) {
        return Array.from(store.approvals.values()).filter((a) => a.status === 'pending');
      }
      if (name.includes('approvals:getByExecution')) {
        return Array.from(store.approvals.values()).filter((a) => a.executionId === args?.executionId);
      }
      return null;
    },

    async mutation(fnRef: any, args: any = {}) {
      const store = getStore();
      const name = getFunctionName(fnRef);
      const now = new Date().toISOString();

      if (name.includes('saveWorkflow')) {
        const id = args.customId || `workflow_${Date.now()}`;
        const existing = store.workflows.get(id);
        const record = {
          _id: id,
          customId: id,
          name: args.name || 'Untitled Workflow',
          description: args.description,
          category: args.category,
          tags: args.tags,
          difficulty: args.difficulty,
          estimatedTime: args.estimatedTime,
          nodes: args.nodes || [],
          edges: args.edges || [],
          version: args.version,
          isTemplate: args.isTemplate || false,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        };
        store.workflows.set(id, record);
        return id;
      }
      if (name.includes('deleteWorkflow')) {
        const id = args?.id;
        store.workflows.delete(id);
        return { success: true };
      }
      if (name.includes('deleteWorkflowsWithoutUserId')) {
        return { deleted: 0 };
      }
      if (name.includes('seedOfficialTemplate')) {
        const id = args.customId;
        if (store.templates.has(id)) {
          return { success: false, message: 'Already exists' };
        }
        store.templates.set(id, { _id: id, ...args, isTemplate: true, createdAt: now, updatedAt: now });
        return { success: true };
      }
      if (name.includes('updateTemplateStructure')) {
        const id = args.customId;
        const existing = store.templates.get(id);
        if (existing) {
          store.templates.set(id, { ...existing, ...args, updatedAt: now });
        }
        return { success: true };
      }
      if (name.includes('apiKeys:verify')) {
        return { valid: false, error: 'Convex not configured (in-memory mode)' };
      }
      if (name.includes('apiKeys:generate')) {
        const id = `key_${Date.now()}`;
        const key = `oab_local_${Math.random().toString(36).slice(2, 18)}`;
        store.apiKeys.set(id, { _id: id, name: args.name || 'Local Key', keyPrefix: key.slice(0, 12), createdAt: now });
        return { id, key };
      }
      if (name.includes('apiKeys:revoke')) {
        store.apiKeys.delete(args?.id);
        return { success: true };
      }
      if (name.includes('userLLMKeys:updateKeyUsage')) {
        return { success: true };
      }
      return { success: true };
    },
  };
}
