'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { collection, serverTimestamp } from 'firebase/firestore';
import {
  ArrowLeft,
  Loader2,
  MessageSquare,
  Paperclip,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';

import AssistantUnifiedSidebar from '@/components/app/assistant-unified-sidebar';
import Header from '@/components/app/header';
import MarkdownMessage from '@/components/app/markdown-message';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useFirestore, useUser } from '@/firebase';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import {
  ASSISTANT_WORKSPACE_STORAGE_KEY,
  LEGACY_ASSISTANT_HISTORY_STORAGE_KEY,
  type AssistantConversation,
  type AssistantWorkspace,
  buildConversationTitle,
  createAssistantConversation,
  createAssistantId,
  createAssistantProject,
  createDefaultAssistantWorkspace,
  DEFAULT_CONVERSATION_TITLE,
  parseAssistantWorkspace,
} from '@/lib/assistant-workspace';
import { cn } from '@/lib/utils';

type AttachedFile = {
  name: string;
  data: string;
  type: string;
};

type ChatRequestMessage = {
  role: 'user' | 'model';
  content: string;
};

function sortByUpdatedAt<T extends { updatedAt: number }>(items: T[]) {
  return [...items].sort((left, right) => right.updatedAt - left.updatedAt);
}

function touchProjectUpdatedAt(
  workspace: AssistantWorkspace,
  projectId: string | null,
  updatedAt: number
) {
  if (!projectId) {
    return workspace.projects;
  }

  return workspace.projects.map(project =>
    project.id === projectId ? { ...project, updatedAt } : project
  );
}

export default function AssistantWorkspacePage() {
  const [workspace, setWorkspace] = useState<AssistantWorkspace>(() =>
    createDefaultAssistantWorkspace()
  );
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);

  const firestore = useFirestore();
  const { user } = useUser();

  useEffect(() => {
    try {
      const rawWorkspace = localStorage.getItem(ASSISTANT_WORKSPACE_STORAGE_KEY);
      const rawLegacyHistory = localStorage.getItem(LEGACY_ASSISTANT_HISTORY_STORAGE_KEY);
      const legacyHistory = rawLegacyHistory ? JSON.parse(rawLegacyHistory) : undefined;

      setWorkspace(parseAssistantWorkspace(rawWorkspace, legacyHistory));

      if (rawLegacyHistory) {
        localStorage.removeItem(LEGACY_ASSISTANT_HISTORY_STORAGE_KEY);
      }
    } catch {
      setWorkspace(createDefaultAssistantWorkspace());
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    localStorage.setItem(
      ASSISTANT_WORKSPACE_STORAGE_KEY,
      JSON.stringify(workspace)
    );
  }, [workspace, isReady]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== ASSISTANT_WORKSPACE_STORAGE_KEY) {
        return;
      }

      setWorkspace(parseAssistantWorkspace(event.newValue));
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [isReady]);

  const activeConversation =
    workspace.conversations.find(
      conversation => conversation.id === workspace.activeConversationId
    ) ?? workspace.conversations[0] ?? null;

  const activeMessages = activeConversation?.messages ?? [];
  const activeProject =
    workspace.projects.find(project => project.id === activeConversation?.projectId) ??
    null;

  useEffect(() => {
    if (!scrollAreaRef.current) {
      return;
    }

    const viewport = scrollAreaRef.current.querySelector(
      'div[data-radix-scroll-area-viewport]'
    );
    if (viewport) {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
    }
  }, [activeConversation?.id, activeMessages.length, isLoading]);

  const removeAttachedFile = () => {
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const updateConversation = (
    conversationId: string,
    updater: (conversation: AssistantConversation) => AssistantConversation
  ) => {
    setWorkspace(previousWorkspace => {
      let nextConversationProjectId: string | null = null;
      let nextUpdatedAt = Date.now();

      const nextConversations = previousWorkspace.conversations.map(conversation => {
        if (conversation.id !== conversationId) {
          return conversation;
        }

        const updatedConversation = updater(conversation);
        nextConversationProjectId = updatedConversation.projectId;
        nextUpdatedAt = updatedConversation.updatedAt;
        return updatedConversation;
      });

      return {
        ...previousWorkspace,
        conversations: nextConversations,
        projects: touchProjectUpdatedAt(
          previousWorkspace,
          nextConversationProjectId,
          nextUpdatedAt
        ),
      };
    });
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        variant: 'destructive',
        title: 'Tệp quá lớn',
        description: 'Kích thước tệp không được vượt quá 20MB.',
      });
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = loadEvent => {
        const data = loadEvent.target?.result as string;
        setAttachedFile({
          name: file.name,
          data,
          type: file.type,
        });
      };
      reader.readAsDataURL(file);
    } catch {
      toast({
        variant: 'destructive',
        title: 'Lỗi tệp',
        description: 'Không thể đọc tệp. Vui lòng thử lại.',
      });
    }
  };

  const handleNewChat = () => {
    if (isLoading) {
      return;
    }

    const nextConversation = createAssistantConversation(workspace.activeProjectId);

    setWorkspace(previousWorkspace => ({
      ...previousWorkspace,
      conversations: [nextConversation, ...previousWorkspace.conversations],
      activeConversationId: nextConversation.id,
    }));

    setInput('');
    removeAttachedFile();

    toast({
      title: 'Đã tạo đoạn chat mới',
      description: workspace.activeProjectId
        ? 'Đoạn chat mới sẽ được gắn với dự án đang chọn.'
        : 'Bạn đang ở cuộc trò chuyện mới.',
    });
  };

  const handleSelectConversation = (conversationId: string) => {
    if (isLoading) {
      return;
    }

    setWorkspace(previousWorkspace => {
      const selectedConversation = previousWorkspace.conversations.find(
        conversation => conversation.id === conversationId
      );

      return {
        ...previousWorkspace,
        activeConversationId: conversationId,
        activeProjectId: selectedConversation?.projectId ?? null,
      };
    });

    setInput('');
    removeAttachedFile();
  };

  const handleSelectProject = (projectId: string | null) => {
    if (isLoading) {
      return;
    }

    setWorkspace(previousWorkspace => {
      if (projectId === null) {
        return {
          ...previousWorkspace,
          activeProjectId: null,
        };
      }

      const candidateConversation = sortByUpdatedAt(
        previousWorkspace.conversations.filter(
          conversation => conversation.projectId === projectId
        )
      )[0];

      if (candidateConversation) {
        return {
          ...previousWorkspace,
          activeConversationId: candidateConversation.id,
          activeProjectId: projectId,
        };
      }

      const nextConversation = createAssistantConversation(projectId);
      return {
        ...previousWorkspace,
        activeConversationId: nextConversation.id,
        activeProjectId: projectId,
        conversations: [nextConversation, ...previousWorkspace.conversations],
      };
    });

    setInput('');
    removeAttachedFile();
  };

  const handleCreateProject = () => {
    const defaultName =
      activeConversation && activeConversation.title !== DEFAULT_CONVERSATION_TITLE
        ? activeConversation.title.replace(/\.\.\.$/, '')
        : `Dự án ${workspace.projects.length + 1}`;
    const name = window.prompt('Nhập tên dự án mới', defaultName)?.trim();

    if (!name) {
      return;
    }

    const nextProject = createAssistantProject(name);

    setWorkspace(previousWorkspace => {
      const now = Date.now();
      const nextConversations = previousWorkspace.conversations.map(conversation =>
        conversation.id === previousWorkspace.activeConversationId
          ? {
              ...conversation,
              projectId: nextProject.id,
              updatedAt: now,
            }
          : conversation
      );

      return {
        ...previousWorkspace,
        projects: [nextProject, ...previousWorkspace.projects],
        conversations: nextConversations,
        activeProjectId: nextProject.id,
      };
    });

    toast({
      title: 'Đã tạo dự án mới',
      description: `Cuộc trò chuyện hiện tại đã được đưa vào dự án "${name}".`,
    });
  };

  const handleAttachActiveConversation = (projectId: string) => {
    if (!activeConversation) {
      return;
    }

    const targetProject = workspace.projects.find(project => project.id === projectId);
    const now = Date.now();

    setWorkspace(previousWorkspace => ({
      ...previousWorkspace,
      activeProjectId: projectId,
      conversations: previousWorkspace.conversations.map(conversation =>
        conversation.id === previousWorkspace.activeConversationId
          ? {
              ...conversation,
              projectId,
              updatedAt: now,
            }
          : conversation
      ),
      projects: previousWorkspace.projects.map(project =>
        project.id === projectId ? { ...project, updatedAt: now } : project
      ),
    }));

    toast({
      title: 'Đã lưu vào dự án',
      description: targetProject
        ? `Cuộc trò chuyện hiện tại đã được gắn với "${targetProject.name}".`
        : 'Dự án đã được cập nhật.',
    });
  };

  const handlePromptSelection = (prompt: string) => {
    setInput(prompt);
    requestAnimationFrame(() => promptInputRef.current?.focus());
  };

  const handleSendMessage = async () => {
    if (!activeConversation || (!input.trim() && !attachedFile) || isLoading) {
      return;
    }

    const trimmedInput = input.trim();
    const now = Date.now();
    const conversationId = activeConversation.id;
    const resolvedProjectId = activeConversation.projectId ?? workspace.activeProjectId;
    const messageContent = trimmedInput || `[Tệp: ${attachedFile?.name}]`;
    const userMessage = {
      id: createAssistantId('msg'),
      role: 'user' as const,
      content: messageContent,
      createdAt: now,
    };
    const optimisticMessages = [...activeConversation.messages, userMessage];
    const nextConversationTitle =
      activeConversation.title !== DEFAULT_CONVERSATION_TITLE
        ? activeConversation.title
        : buildConversationTitle(trimmedInput || attachedFile?.name || '');

    updateConversation(conversationId, conversation => ({
      ...conversation,
      title: nextConversationTitle,
      projectId: resolvedProjectId,
      messages: optimisticMessages,
      updatedAt: now,
    }));

    setInput('');
    setIsLoading(true);

    const body: {
      history: ChatRequestMessage[];
      prompt: string;
      attachedFile?: AttachedFile;
    } = {
      history: optimisticMessages.map(message => ({
        role: message.role,
        content: message.content,
      })),
      prompt: trimmedInput,
    };

    if (attachedFile) {
      body.attachedFile = attachedFile;
    }

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.body) {
        throw new Error('Không thể khởi tạo luồng dữ liệu.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = '';
      let isFirstChunk = true;
      const assistantMessageId = createAssistantId('msg');

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) {
            continue;
          }

          const jsonStr = line.substring(6).trim();
          if (!jsonStr) {
            continue;
          }

          try {
            const data = JSON.parse(jsonStr);

            if (data.chunk) {
              if (isFirstChunk) {
                updateConversation(conversationId, conversation => ({
                  ...conversation,
                  messages: [
                    ...conversation.messages,
                    {
                      id: assistantMessageId,
                      role: 'model',
                      content: '',
                      createdAt: Date.now(),
                    },
                  ],
                  updatedAt: Date.now(),
                }));
                isFirstChunk = false;
              }

              accumulatedContent += data.chunk;
              updateConversation(conversationId, conversation => {
                const nextMessages = [...conversation.messages];
                const lastMessage = nextMessages[nextMessages.length - 1];

                if (lastMessage && lastMessage.role === 'model') {
                  nextMessages[nextMessages.length - 1] = {
                    ...lastMessage,
                    content: accumulatedContent,
                  };
                }

                return {
                  ...conversation,
                  messages: nextMessages,
                  updatedAt: Date.now(),
                };
              });
            } else if (data.error) {
              throw new Error(data.error);
            }
          } catch (error) {
            if (error instanceof SyntaxError) {
              continue;
            }
            throw error;
          }
        }
      }

      if (user && firestore) {
        addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'imageInteractions'), {
          userId: user.uid,
          title: nextConversationTitle.substring(0, 50),
          initialRecognitionDescription: 'Hội thoại GustoBots',
          generatedTextContent: accumulatedContent,
          originalImageUrl: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error: any) {
      const isQuotaError =
        error.message?.includes('quá tải') || error.message?.includes('429');

      toast({
        variant: 'destructive',
        title: isQuotaError ? 'Giới hạn yêu cầu' : 'Lỗi GustoBots',
        description: error.message || 'Đã có lỗi xảy ra.',
      });

      setInput(trimmedInput);
    } finally {
      setIsLoading(false);
      removeAttachedFile();
    }
  };

  const sortedConversations = sortByUpdatedAt(workspace.conversations);
  const sortedProjects = sortByUpdatedAt(workspace.projects);
  const normalizedSearch = sidebarSearch.trim().toLowerCase();

  const visibleConversations = sortedConversations.filter(conversation => {
    const matchesProject = workspace.activeProjectId
      ? conversation.projectId === workspace.activeProjectId
      : true;

    if (!matchesProject) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const projectName =
      sortedProjects.find(project => project.id === conversation.projectId)?.name ?? '';
    const matchesSearch =
      conversation.title.toLowerCase().includes(normalizedSearch) ||
      projectName.toLowerCase().includes(normalizedSearch) ||
      conversation.messages.some(message =>
        message.content.toLowerCase().includes(normalizedSearch)
      );

    return matchesSearch;
  });

  const visibleProjects = sortedProjects.filter(project => {
    if (!normalizedSearch) {
      return true;
    }

    return project.name.toLowerCase().includes(normalizedSearch);
  });

  const canAttachToProject =
    !!activeConversation &&
    !!workspace.activeProjectId &&
    activeConversation.projectId !== workspace.activeProjectId;

  if (!isReady || !activeConversation) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex-grow">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/"
              className="assistant-back-link flex items-center text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Quay lại trang chủ
            </Link>

            <div className="assistant-status-pill flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-primary">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              Lịch sử đang được lưu cục bộ
            </div>
          </div>

          <Card className="assistant-shell-card min-h-[78vh] overflow-hidden border-none bg-card/60 shadow-2xl ring-1 ring-primary/10 backdrop-blur-md lg:h-[78vh]">
            <div className="flex h-full flex-col lg:flex-row">
              <div className="flex min-h-0 flex-1 flex-col">
                <CardHeader className="assistant-shell-header border-b bg-primary/10 py-5">
                  <CardTitle className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="rounded-2xl bg-primary p-2.5 shadow-lg">
                        <Sparkles className="h-6 w-6 text-primary-foreground" />
                      </div>

                      <div className="min-w-0">
                        <p className="assistant-shell-title truncate text-xl font-black italic text-primary">
                          {activeConversation.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="assistant-shell-meta rounded-full bg-background/70 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">
                            {activeProject ? activeProject.name : 'Chưa gắn dự án'}
                          </span>
                          <span className="assistant-shell-count text-[11px] font-medium text-muted-foreground">
                            {activeMessages.length} tin nhắn
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCreateProject}
                        disabled={isLoading}
                        className="rounded-full border-primary/20 bg-background/60"
                      >
                        Tạo dự án
                      </Button>
                      <div className="rounded-full border border-primary/15 bg-background/60 px-4 py-2 text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">
                        Workspace kiểu ChatGPT
                      </div>
                    </div>
                  </CardTitle>
                </CardHeader>

                <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
                  <ScrollArea className="flex-1 p-6 md:p-10" ref={scrollAreaRef}>
                    <div className="mx-auto max-w-4xl space-y-10">
                      {activeMessages.length === 0 && (
                        <div className="assistant-empty-state animate-in fade-in zoom-in duration-1000 flex flex-col items-center justify-center space-y-8 py-24 text-center">
                          <div className="relative">
                            <MessageSquare className="h-24 w-24 text-primary/10" />
                            <Sparkles className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-primary" />
                          </div>

                          <div className="space-y-3">
                            <h2 className="assistant-empty-title text-3xl font-black italic text-foreground">
                              Xin chào, tôi là GustoBots
                            </h2>
                            <p className="assistant-empty-text mx-auto max-w-md font-medium text-muted-foreground">
                              Mỗi đoạn chat giờ đều có lịch sử riêng, có thể gắn vào dự án và
                              mở lại bất cứ lúc nào từ sidebar.
                            </p>
                          </div>

                          <div className="flex flex-wrap justify-center gap-3">
                            <Button
                              variant="outline"
                              onClick={() =>
                                handlePromptSelection('Cách nấu bún bò Huế chuẩn vị cố đô?')
                              }
                              className="assistant-suggestion-button rounded-full border-primary/20 px-6 font-bold italic transition-all hover:bg-primary/10 hover:text-primary"
                            >
                              Bún bò Huế
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() =>
                                handlePromptSelection(
                                  'Phối đồ với áo dài màu tím nhạt thế nào cho sang?'
                                )
                              }
                              className="assistant-suggestion-button rounded-full border-primary/20 px-6 font-bold italic transition-all hover:bg-primary/10 hover:text-primary"
                            >
                              Phối đồ Áo dài
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() =>
                                handlePromptSelection(
                                  'Mâm cơm Tết miền Nam có gì đặc biệt?'
                                )
                              }
                              className="assistant-suggestion-button rounded-full border-primary/20 px-6 font-bold italic transition-all hover:bg-primary/10 hover:text-primary"
                            >
                              Mâm cơm Tết
                            </Button>
                          </div>
                        </div>
                      )}

                      {activeMessages.map(message => (
                        <div
                          key={message.id}
                          className={cn(
                            'group flex items-start gap-5',
                            message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                          )}
                        >
                          <Avatar
                            className={cn(
                              'assistant-avatar h-12 w-12 shrink-0 border-2 shadow-md transition-transform group-hover:scale-110',
                              message.role === 'user'
                                ? 'assistant-avatar-user border-primary'
                                : 'assistant-avatar-model border-accent bg-primary'
                            )}
                          >
                            <AvatarFallback
                            className={
                                message.role === 'user'
                                  ? 'assistant-avatar-fallback-user bg-background'
                                  : 'assistant-avatar-fallback-model text-primary-foreground'
                              }
                            >
                              {message.role === 'user' ? (
                                <User className="h-6 w-6" />
                              ) : (
                                <Sparkles className="h-6 w-6" />
                              )}
                            </AvatarFallback>
                          </Avatar>

                          <div
                            className={cn(
                              'assistant-bubble max-w-[80%] rounded-3xl border p-5 text-sm leading-relaxed shadow-sm transition-all duration-300',
                              message.role === 'user'
                                ? 'assistant-bubble-user rounded-tr-none border-primary/20 bg-primary text-primary-foreground'
                                : 'assistant-bubble-model rounded-tl-none border-border bg-card group-hover:border-primary/30 group-hover:shadow-md'
                            )}
                          >
                            <MarkdownMessage content={message.content} role={message.role} />
                          </div>
                        </div>
                      ))}

                      {isLoading &&
                        activeMessages.length > 0 &&
                        activeMessages[activeMessages.length - 1].role === 'user' && (
                          <div className="animate-in fade-in duration-300 flex flex-row items-start gap-5">
                            <Avatar className="assistant-avatar assistant-avatar-model h-12 w-12 shrink-0 border-2 border-accent bg-primary shadow-md">
                              <AvatarFallback className="assistant-avatar-fallback-model animate-pulse text-primary-foreground">
                                <Sparkles className="h-6 w-6" />
                              </AvatarFallback>
                            </Avatar>
                            <div className="assistant-loading-bubble flex items-center gap-4 rounded-3xl rounded-tl-none border border-border bg-card p-5 shadow-inner">
                              <Loader2 className="h-5 w-5 animate-spin text-primary" />
                              <span className="assistant-loading-text text-xs font-bold italic tracking-wider text-muted-foreground">
                                GustoBots đang phân tích dữ liệu chuyên sâu...
                              </span>
                            </div>
                          </div>
                        )}
                    </div>
                  </ScrollArea>

                  <div className="assistant-composer-shell border-t bg-background p-6 md:p-8">
                    {attachedFile && (
                      <div className="assistant-attachment-chip mx-auto mb-4 flex max-w-4xl items-center justify-between rounded-xl border border-primary/20 bg-primary/10 p-3">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Paperclip className="h-4 w-4 text-primary" />
                          <span className="truncate text-primary">{attachedFile.name}</span>
                        </div>
                        <Button
                          onClick={removeAttachedFile}
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 hover:bg-destructive/20 hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}

                    <div className="assistant-composer mx-auto flex max-w-4xl gap-4 rounded-[2rem] border bg-muted/30 p-2.5 shadow-inner transition-all focus-within:ring-2 ring-primary/30">
                      <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleFileSelect}
                        className="hidden"
                        accept=".pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.pptx,.jpg,.jpeg,.png,.gif,.webp"
                      />

                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        variant="ghost"
                        size="sm"
                        className="assistant-composer-action h-12 w-12 rounded-full p-0 text-muted-foreground transition-all hover:bg-primary/10 hover:text-primary"
                        title="Đính kèm tệp"
                        disabled={isLoading}
                      >
                        <Paperclip className="h-5 w-5" />
                      </Button>

                      <Input
                        ref={promptInputRef}
                        value={input}
                        onChange={event => setInput(event.target.value)}
                        onKeyDown={event => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        placeholder="Hỏi về món ăn, code, phân tích dữ liệu hoặc lưu cuộc trò chuyện này vào dự án..."
                        className="assistant-composer-input border-none bg-transparent px-6 py-7 text-base font-medium focus-visible:ring-0"
                        disabled={isLoading}
                      />

                      <Button
                        onClick={handleSendMessage}
                        disabled={isLoading || (!input.trim() && !attachedFile)}
                        className="assistant-composer-send h-14 w-14 shrink-0 rounded-full bg-primary p-0 shadow-xl transition-all hover:scale-105 hover:bg-primary/90 active:scale-95"
                      >
                        <Send className="h-6 w-6 text-primary-foreground" />
                        <span className="sr-only">Gửi</span>
                      </Button>
                    </div>

                    <div className="mx-auto mt-4 max-w-4xl text-center">
                      <p className="assistant-composer-hint text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                        Mỗi cuộc trò chuyện và dự án đều được lưu lại trên trình duyệt này
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="assistant-sidebar-panel w-full border-t border-border/60 bg-background/50 p-3 lg:w-[360px] lg:border-l lg:border-t-0 lg:p-4">
                <AssistantUnifiedSidebar
                  activeConversationId={activeConversation.id}
                  activeProjectId={workspace.activeProjectId}
                  canAttachToProject={canAttachToProject}
                  conversations={visibleConversations}
                  isLoading={isLoading}
                  projects={visibleProjects}
                  searchValue={sidebarSearch}
                  onAttachActiveConversation={handleAttachActiveConversation}
                  onCreateProject={handleCreateProject}
                  onNewChat={handleNewChat}
                  onSearchChange={setSidebarSearch}
                  onSelectConversation={handleSelectConversation}
                  onSelectProject={handleSelectProject}
                  onSelectPrompt={handlePromptSelection}
                />
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
