"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { deleteConversationAction } from "@/app/(chat)/actions";
import type { Conversation } from "@/types/database";

interface ConversationItemProps {
  conversation: Conversation;
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function ConversationItem({ conversation }: ConversationItemProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const isActive = pathname === `/chat/${conversation.id}`;

  function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    startTransition(async () => {
      await deleteConversationAction(conversation.id);
      if (isActive) {
        router.push("/chat");
      }
    });
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => router.push(`/chat/${conversation.id}`)}
      onKeyDown={(e) => { if (e.key === "Enter") router.push(`/chat/${conversation.id}`); }}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-sidebar-accent",
        isActive && "bg-sidebar-accent text-sidebar-accent-foreground"
      )}
    >
      <div className="flex-1 truncate">
        <p className="truncate font-medium">{conversation.title}</p>
        <p className="text-xs text-muted-foreground">
          {formatRelativeTime(conversation.updated_at)}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
        onClick={handleDelete}
        disabled={isPending}
      >
        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
      </Button>
    </div>
  );
}
