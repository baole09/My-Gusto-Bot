'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import {
  AppWindow,
  ChevronRight,
  FolderKanban,
  ImageIcon,
  Plus,
  Search,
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

type AssistantWorkspaceSidebarProps = {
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
};

const quickActions = [
  {
    title: 'Ảnh',
    href: '/?mode=upload',
    icon: ImageIcon,
  },
  {
    title: 'Ứng dụng',
    icon: AppWindow,
  },
  {
    title: 'Nghiên cứu chuyên sâu',
    icon: Telescope,
  },
];

export default function AssistantWorkspaceSidebar({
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
}: AssistantWorkspaceSidebarProps) {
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
    <aside className="flex h-full min-h-[24rem] w-full flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#111111] text-white shadow-2xl">
      <div className="border-b border-white/10 px-4 py-4">
        <Button
          onClick={onNewChat}
          disabled={isLoading}
          className="h-11 w-full justify-start rounded-2xl bg-white text-black shadow-none transition-colors hover:bg-white/90"
        >
          <Plus className="h-4 w-4" />
          Đoạn chat mới
        </Button>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input
            ref={searchInputRef}
            value={searchValue}
            onChange={event => onSearchChange(event.target.value)}
            placeholder="Tìm kiếm đoạn chat"
            className="h-11 rounded-2xl border-white/10 bg-white/5 pl-11 pr-20 text-white placeholder:text-zinc-500"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
            Ctrl K
          </span>
        </div>
      </div>

      <ScrollArea className="flex-1 px-2 py-3">
        <div className="space-y-4">
          <section className="px-2">
            <div className="space-y-1">
              {quickActions.map(action => {
                const Icon = action.icon;

                if (action.href) {
                  return (
                    <Button
                      key={action.title}
                      asChild
                      variant="ghost"
                      className="h-10 w-full justify-start rounded-xl px-3 text-zinc-200 hover:bg-white/5 hover:text-white"
                    >
                      <Link href={action.href}>
                        <Icon className="h-4 w-4" />
                        {action.title}
                      </Link>
                    </Button>
                  );
                }

                return (
                  <Button
                    key={action.title}
                    type="button"
                    variant="ghost"
                    className="h-10 w-full justify-start rounded-xl px-3 text-zinc-200 hover:bg-white/5 hover:text-white"
                    disabled
                  >
                    <Icon className="h-4 w-4" />
                    {action.title}
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="px-2 pt-1">
            <div className="mb-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                className={cn(
                  'flex items-center gap-1 text-sm font-medium text-zinc-300 transition-colors hover:text-white',
                  activeProjectId === null && 'text-white'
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
                className="h-8 w-8 rounded-full text-zinc-300 hover:bg-white/5 hover:text-white"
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
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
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
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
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
                className="mt-3 h-10 w-full justify-start rounded-xl border border-white/10 bg-white/5 px-3 text-zinc-200 hover:bg-white/10 hover:text-white"
              >
                Lưu chat hiện tại vào dự án này
              </Button>
            )}
          </section>

          <section className="px-2">
            <div className="mb-2 px-3 text-sm font-medium text-zinc-400">
              Các đoạn chat của bạn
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
                        ? 'bg-white/10 text-white'
                        : 'text-zinc-200 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    <p className="truncate">{conversation.title}</p>
                  </button>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-sm text-zinc-500">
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
