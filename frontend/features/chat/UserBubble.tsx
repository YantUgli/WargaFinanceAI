import React from "react";

// The owner's own message: one bubble style for the Catat thread and the
// landing page examples.
export default function UserBubble({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={`max-w-[85%] whitespace-pre-wrap rounded-sheet rounded-br-[6px] bg-accent-catat-deep px-4 py-2.5 text-base text-on-accent ${className}`}
    >
      {children}
    </p>
  );
}
