export type AssistantMessage = {
  id: string;
  role: 'user' | 'model';
  content: string;
  createdAt: number;
};

export type AssistantConversation = {
  id: string;
  title: string;
  projectId: string | null;
  messages: AssistantMessage[];
  createdAt: number;
  updatedAt: number;
};

export type AssistantProject = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
};

export type AssistantWorkspace = {
  version: 1;
  conversations: AssistantConversation[];
  projects: AssistantProject[];
  activeConversationId: string | null;
  activeProjectId: string | null;
};

type LegacyMessage = {
  role?: string;
  content?: string;
};

function normalizeRole(value: unknown): 'user' | 'model' {
  return value === 'model' ? 'model' : 'user';
}

export const ASSISTANT_WORKSPACE_STORAGE_KEY = 'gustoAssistantWorkspaceV1';
export const LEGACY_ASSISTANT_HISTORY_STORAGE_KEY = 'gustoAssistantHistory';
export const DEFAULT_CONVERSATION_TITLE = 'New chat';

export function createAssistantId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildConversationTitle(value: string) {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return DEFAULT_CONVERSATION_TITLE;
  }

  return normalized.length > 36
    ? `${normalized.slice(0, 36).trim()}...`
    : normalized;
}

export function createAssistantConversation(projectId: string | null = null) {
  const now = Date.now();
  return {
    id: createAssistantId('chat'),
    title: DEFAULT_CONVERSATION_TITLE,
    projectId,
    messages: [],
    createdAt: now,
    updatedAt: now,
  } satisfies AssistantConversation;
}

export function createAssistantProject(name: string) {
  const now = Date.now();
  return {
    id: createAssistantId('project'),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
  } satisfies AssistantProject;
}

export function createDefaultAssistantWorkspace() {
  const firstConversation = createAssistantConversation();
  return {
    version: 1,
    conversations: [firstConversation],
    projects: [],
    activeConversationId: firstConversation.id,
    activeProjectId: null,
  } satisfies AssistantWorkspace;
}

function normalizeLegacyMessages(legacyMessages: unknown) {
  if (!Array.isArray(legacyMessages)) {
    return [];
  }

  const baseTime = Date.now();
  return legacyMessages
    .filter((message): message is LegacyMessage => typeof message === 'object' && message !== null)
    .map((message, index) => ({
      id: createAssistantId('msg'),
      role: normalizeRole(message.role),
      content: typeof message.content === 'string' ? message.content : '',
      createdAt: baseTime + index,
    } satisfies AssistantMessage))
    .filter(message => message.content.trim().length > 0);
}

function normalizeProjects(rawProjects: unknown) {
  if (!Array.isArray(rawProjects)) {
    return [];
  }

  return rawProjects
    .filter((project): project is Partial<AssistantProject> => typeof project === 'object' && project !== null)
    .map(project => {
      const now = Date.now();
      return {
        id:
          typeof project.id === 'string' && project.id.trim()
            ? project.id
            : createAssistantId('project'),
        name:
          typeof project.name === 'string' && project.name.trim()
            ? project.name.trim()
            : 'Du an moi',
        createdAt:
          typeof project.createdAt === 'number' ? project.createdAt : now,
        updatedAt:
          typeof project.updatedAt === 'number' ? project.updatedAt : now,
      } satisfies AssistantProject;
    });
}

function normalizeConversations(rawConversations: unknown) {
  if (!Array.isArray(rawConversations)) {
    return [];
  }

  return rawConversations
    .filter(
      (conversation): conversation is Partial<AssistantConversation> =>
        typeof conversation === 'object' && conversation !== null
    )
    .map(conversation => {
      const now = Date.now();
      const rawMessages = Array.isArray(conversation.messages)
        ? conversation.messages
        : [];

      const messages = rawMessages
        .filter(message => typeof message === 'object' && message !== null)
        .map((message, index) => ({
          id:
            typeof (message as Partial<AssistantMessage>).id === 'string' &&
            (message as Partial<AssistantMessage>).id?.trim()
              ? (message as Partial<AssistantMessage>).id!
              : createAssistantId('msg'),
          role: normalizeRole((message as Partial<AssistantMessage>).role),
          content:
            typeof (message as Partial<AssistantMessage>).content === 'string'
              ? (message as Partial<AssistantMessage>).content!
              : '',
          createdAt:
            typeof (message as Partial<AssistantMessage>).createdAt === 'number'
              ? (message as Partial<AssistantMessage>).createdAt!
              : now + index,
        } satisfies AssistantMessage))
        .filter(message => message.content.trim().length > 0);

      const firstUserMessage = messages.find(message => message.role === 'user');
      const derivedTitle = firstUserMessage
        ? buildConversationTitle(firstUserMessage.content)
        : DEFAULT_CONVERSATION_TITLE;

      return {
        id:
          typeof conversation.id === 'string' && conversation.id.trim()
            ? conversation.id
            : createAssistantId('chat'),
        title:
          typeof conversation.title === 'string' && conversation.title.trim()
            ? conversation.title.trim()
            : derivedTitle,
        projectId:
          typeof conversation.projectId === 'string' && conversation.projectId.trim()
            ? conversation.projectId
            : null,
        messages,
        createdAt:
          typeof conversation.createdAt === 'number'
            ? conversation.createdAt
            : messages[0]?.createdAt ?? now,
        updatedAt:
          typeof conversation.updatedAt === 'number'
            ? conversation.updatedAt
            : messages[messages.length - 1]?.createdAt ?? now,
      } satisfies AssistantConversation;
    });
}

export function parseAssistantWorkspace(
  rawWorkspace: string | null,
  legacyMessages?: unknown
) {
  let parsedWorkspace: Partial<AssistantWorkspace> | null = null;

  if (rawWorkspace) {
    try {
      parsedWorkspace = JSON.parse(rawWorkspace) as Partial<AssistantWorkspace>;
    } catch {
      parsedWorkspace = null;
    }
  }

  const normalizedProjects = normalizeProjects(parsedWorkspace?.projects);
  let normalizedConversations = normalizeConversations(parsedWorkspace?.conversations);

  if (normalizedConversations.length === 0) {
    const migratedMessages = normalizeLegacyMessages(legacyMessages);
    if (migratedMessages.length > 0) {
      const migratedConversation = createAssistantConversation();
      normalizedConversations = [
        {
          ...migratedConversation,
          title: buildConversationTitle(
            migratedMessages.find(message => message.role === 'user')?.content ??
              DEFAULT_CONVERSATION_TITLE
          ),
          messages: migratedMessages,
          createdAt: migratedMessages[0]?.createdAt ?? migratedConversation.createdAt,
          updatedAt:
            migratedMessages[migratedMessages.length - 1]?.createdAt ??
            migratedConversation.updatedAt,
        },
      ];
    }
  }

  if (normalizedConversations.length === 0) {
    normalizedConversations = [createAssistantConversation()];
  }

  const projectIds = new Set(normalizedProjects.map(project => project.id));
  normalizedConversations = normalizedConversations.map(conversation => ({
    ...conversation,
    projectId:
      conversation.projectId && projectIds.has(conversation.projectId)
        ? conversation.projectId
        : null,
  }));

  const activeConversationId =
    parsedWorkspace?.activeConversationId &&
    normalizedConversations.some(
      conversation => conversation.id === parsedWorkspace?.activeConversationId
    )
      ? parsedWorkspace.activeConversationId
      : normalizedConversations[0].id;

  const activeProjectId =
    parsedWorkspace?.activeProjectId &&
    normalizedProjects.some(project => project.id === parsedWorkspace?.activeProjectId)
      ? parsedWorkspace.activeProjectId
      : null;

  return {
    version: 1,
    conversations: normalizedConversations,
    projects: normalizedProjects,
    activeConversationId,
    activeProjectId,
  } satisfies AssistantWorkspace;
}
