'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import {
  type LucideIcon,
  AppWindow,
  Braces,
  ChevronRight,
  FolderKanban,
  ImageIcon,
  MessageSquareText,
  Plus,
  Search,
  Sparkles,
  Telescope,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type {
  AssistantConversation,
  AssistantProject,
} from '@/lib/assistant-workspace';
import { cn } from '@/lib/utils';

type AssistantUnifiedSidebarProps = {
  activeConversationId: string | null;
  activeProjectId: string | null;
  canAttachToProject: boolean;
  conversations: AssistantConversation[];
  isLoading: boolean;
  projects: AssistantProject[];
  searchValue: string;
  onAttachActiveConversation: (projectId: string) => void;
  onCreateProject: () => void;
  onNewChat: () => void;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onSelectProject: (projectId: string | null) => void;
  onSelectPrompt: (prompt: string) => void;
};

type QuickAction = {
  title: string;
  description: string;
  icon: LucideIcon;
  href?: string;
  prompt?: string;
};

type PromptShortcut = {
  title: string;
  description: string;
  prompt: string;
};

const quickActions: QuickAction[] = [
  {
    title: 'Ảnh',
    description: 'Chuyển sang chế độ phân tích hình ảnh',
    icon: ImageIcon,
    href: '/?mode=upload',
  },
  {
    title: 'Ứng dụng',
    description: 'Khởi tạo ý tưởng ứng dụng cho thương hiệu của bạn',
    icon: AppWindow,
    prompt:
      'Hãy gợi ý 3 ý tưởng ứng dụng kết hợp chủ đề ẩm thực Việt và thời trang hiện đại.',
  },
  {
    title: 'Nghiên cứu chuyên sâu',
    description: 'Chuẩn bị một câu hỏi phân tích dài và chi tiết',
    icon: Telescope,
    prompt:
      'Hãy phân tích chuyên sâu xu hướng thực đơn và phong cách trình bày phù hợp cho một thương hiệu Việt cao cấp.',
  },
  {
    title: 'Codex',
    description: 'Soạn câu trả lời theo dạng checklist có cấu trúc',
    icon: Braces,
    prompt:
      'Hãy trả lời theo dạng checklist từng bước và tách rõ phần nguyên liệu, cách làm, phong cách trình bày.',
  },
];

const promptShortcuts: PromptShortcut[] = [
  {
    title: 'Ẩm thực Việt',
    description: 'Món vùng miền, mâm cỗ, công thức chuẩn vị',
    prompt:
      'Tư vấn giúp tôi một thực đơn món Việt cân bằng giữa truyền thống, đẹp mắt và dễ triển khai.',
  },
  {
    title: 'Phong cách thời trang',
    description: 'Phối màu, chất liệu, hình ảnh thương hiệu',
    prompt:
      'Hãy gợi ý phong cách thời trang phù hợp với một thương hiệu ẩm thực Việt cao cấp.',
  },
];

export default function AssistantUnifiedSidebar({
  activeConversationId,
  activeProjectId,
  canAttachToProject,
  conversations,
  isLoading,
  projects,
  searchValue,
  onAttachActiveConversation,
  onCreateProject,
  onNewChat,
  onSearchChange,
  onSelectConversation,
  onSelectProject,
  onSelectPrompt,
}: AssistantUnifiedSidebarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const selectedProject = projects.find(project => project.id === activeProjectId) ?? null;

  return (
    <aside className="flex h-full min-h-[24rem] w-full flex-col overflow-hidden rounded-[1.75rem] border border-border bg-card text-card-foreground shadow-sm">
      <div className="border-b border-border px-4 py-4">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">
              Workspace GustoBots
            </p>
            <h2 className="mt-1 text-base font-black tracking-tight text-foreground">
              Trợ lý bên cạnh cuộc trò chuyện
            </h2>
          </div>
          <div className="rounded-2xl bg-primary/10 p-3 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
        </div>

        <Button
          onClick={onNewChat}
          disabled={isLoading}
          className="h-11 w-full justify-start rounded-2xl bg-primary text-primary-foreground shadow-none transition-colors hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Đoạn chat mới
        </Button>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            value={searchValue}
            onChange={event => onSearchChange(event.target.value)}
            placeholder="Tìm kiếm đoạn chat"
            className="h-11 rounded-2xl border-border bg-background pl-11 pr-20 text-foreground placeholder:text-muted-foreground"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-full border border-border bg-muted px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Ctrl K
          </span>
        </div>
      </div>

      <ScrollArea className="flex-1 px-2 py-3">
        <div className="space-y-4">
          <section className="px-2">
            <div className="space-y-1.5">
              {quickActions.map(action => {
                const Icon = action.icon;
                const content = (
                  <>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground transition-colors group-hover:bg-primary/15 group-hover:text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="truncate text-sm font-bold text-foreground">{action.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{action.description}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </>
                );

                if (action.href) {
                  return (
                    <Button
                      key={action.title}
                      asChild
                      variant="ghost"
                      className="group h-auto w-full justify-start rounded-2xl px-3 py-3 hover:bg-muted"
                    >
                      <Link href={action.href}>{content}</Link>
                    </Button>
                  );
                }

                return (
                  <Button
                    key={action.title}
                    type="button"
                    variant="ghost"
                    className="group h-auto w-full justify-start rounded-2xl px-3 py-3 hover:bg-muted"
                    onClick={() => action.prompt && onSelectPrompt(action.prompt)}
                  >
                    {content}
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="px-2">
            <div className="mb-2 flex items-center gap-2 px-3">
              <MessageSquareText className="h-4 w-4 text-primary" />
              <h3 className="text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
                GPT
              </h3>
            </div>

            <button
              type="button"
              onClick={() =>
                onSelectPrompt(
                  'Hãy trả lời như một trợ lý cao cấp, súc tích, có cấu trúc và bám sát ngữ cảnh cuộc trò chuyện hiện tại.'
                )
              }
              className="w-full rounded-[1.5rem] border border-border bg-muted/50 p-4 text-left transition-all hover:border-primary/30 hover:bg-primary/10"
            >
              <p className="text-sm font-bold text-foreground">GustoBots Premium</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Chế độ trả lời tập trung vào tư vấn, phân tích và trình bày nội dung rõ ràng.
              </p>
            </button>
          </section>

          <section className="px-2">
            <div className="mb-2 px-3 text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
              Chủ đề nhanh
            </div>

            <div className="space-y-2">
              {promptShortcuts.map(shortcut => (
                <button
                  key={shortcut.title}
                  type="button"
                  onClick={() => onSelectPrompt(shortcut.prompt)}
                  className="w-full rounded-[1.25rem] border border-border bg-muted/50 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/20 hover:bg-muted"
                >
                  <p className="text-sm font-bold text-foreground">{shortcut.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {shortcut.description}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section className="px-2 pt-1">
            <div className="mb-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                className={cn(
                  'flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
                  activeProjectId === null && 'text-foreground'
                )}
              >
                <FolderKanban className="h-4 w-4" />
                Dự án
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onCreateProject}
                className="h-8 w-8 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus className="h-4 w-4" />
                <span className="sr-only">Tạo dự án</span>
              </Button>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                className={cn(
                  'w-full rounded-xl px-3 py-2 text-left text-sm transition-colors',
                  activeProjectId === null
                    ? 'bg-primary/10 text-foreground font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                Tất cả cuộc trò chuyện
              </button>

              {projects.map(project => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className={cn(
                    'w-full rounded-xl px-3 py-2 text-left text-sm transition-colors',
                    activeProjectId === project.id
                      ? 'bg-primary/10 text-foreground font-medium'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {project.name}
                </button>
              ))}
            </div>

            {selectedProject && canAttachToProject && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => onAttachActiveConversation(selectedProject.id)}
                className="mt-3 h-10 w-full justify-start rounded-xl border border-border bg-muted px-3 text-foreground hover:bg-primary/5"
              >
                Lưu chat hiện tại vào dự án này
              </Button>
            )}
          </section>

          <section className="px-2">
            <div className="mb-2 flex items-center justify-between gap-3 px-3">
              <div className="text-sm font-medium text-muted-foreground">
                Các đoạn chat của bạn
              </div>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {conversations.length} mục
              </span>
            </div>

            <div className="space-y-1">
              {conversations.length > 0 ? (
                conversations.map(conversation => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => onSelectConversation(conversation.id)}
                    disabled={isLoading}
                    className={cn(
                      'w-full rounded-xl px-3 py-2 text-left text-sm leading-6 transition-colors',
                      activeConversationId === conversation.id
                        ? 'bg-primary/10 text-foreground font-medium'
                        : 'text-foreground hover:bg-muted'
                    )}
                  >
                    <p className="truncate">{conversation.title}</p>
                  </button>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
                  Chưa có cuộc trò chuyện nào trong bộ lọc hiện tại.
                </div>
              )}
            </div>
          </section>
        </div>
      </ScrollArea>
    </aside>
  );
}
