export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen">
      {/* TODO: Sidebar with conversation list */}
      <aside className="hidden w-64 border-r border-border bg-card md:block">
        <div className="p-4 font-semibold">ChatBridge</div>
      </aside>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
