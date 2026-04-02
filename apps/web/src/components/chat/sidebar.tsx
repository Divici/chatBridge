import { createServerClient } from "@/lib/supabase/server";
import { listConversations } from "@/lib/db/conversations";
import { ConversationList } from "./conversation-list";
import { NewChatButton } from "./new-chat-button";
import { UserMenu } from "./user-menu";

export async function Sidebar() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const conversations = await listConversations();

  return (
    <aside className="flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="p-3">
        <NewChatButton />
      </div>
      <div className="flex-1 overflow-y-auto px-2">
        <ConversationList conversations={conversations} />
      </div>
      <div className="border-t border-sidebar-border p-3">
        <UserMenu email={user?.email ?? ""} />
      </div>
    </aside>
  );
}
