"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createNewConversation } from "@/app/(chat)/actions";

export function NewChatButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const id = await createNewConversation();
      router.push(`/chat/${id}`);
    });
  }

  return (
    <Button
      variant="outline"
      className="w-full justify-start gap-2"
      onClick={handleClick}
      disabled={isPending}
    >
      <Plus className="h-4 w-4" />
      New Chat
    </Button>
  );
}
