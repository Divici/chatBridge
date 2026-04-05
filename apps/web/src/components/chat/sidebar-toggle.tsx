"use client";

import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SidebarToggleProps {
  children: React.ReactNode;
  sidebar: React.ReactNode;
}

export function SidebarToggle({ children, sidebar }: SidebarToggleProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      {isOpen && (
        <div className="relative">
          {sidebar}
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Toggle button */}
        <div className="absolute top-2 left-2 z-10" style={{ left: isOpen ? "16.5rem" : "0.5rem" }}>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setIsOpen((prev) => !prev)}
            title={isOpen ? "Hide sidebar" : "Show sidebar"}
          >
            {isOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </Button>
        </div>

        <main className="flex flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
