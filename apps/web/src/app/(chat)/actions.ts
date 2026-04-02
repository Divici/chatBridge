"use server";

import { createConversation, deleteConversation } from "@/lib/db/conversations";
import { revalidatePath } from "next/cache";

export async function createNewConversation() {
  const conversation = await createConversation();
  revalidatePath("/chat", "layout");
  return conversation.id;
}

export async function deleteConversationAction(id: string) {
  await deleteConversation(id);
  revalidatePath("/chat", "layout");
}
