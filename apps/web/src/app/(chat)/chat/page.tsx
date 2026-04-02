import { MessageSquare } from "lucide-react";
import { NewChatButton } from "@/components/chat/new-chat-button";

export default function ChatPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-center">
        <MessageSquare className="h-12 w-12 text-muted-foreground" />
        <div>
          <h1 className="text-2xl font-bold">ChatBridge</h1>
          <p className="mt-2 text-muted-foreground">
            Start a new conversation
          </p>
        </div>
        <div className="w-48">
          <NewChatButton />
        </div>
      </div>
    </div>
  );
}
