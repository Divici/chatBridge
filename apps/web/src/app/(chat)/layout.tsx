import { Sidebar } from "@/components/chat/sidebar";
import { SidebarToggle } from "@/components/chat/sidebar-toggle";

export const dynamic = "force-dynamic";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarToggle sidebar={<Sidebar />}>
      {children}
    </SidebarToggle>
  );
}
