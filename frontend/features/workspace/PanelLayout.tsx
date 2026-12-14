import React from "react";

interface PanelLayoutProps {
  /** Content of the denomination field (top block on phones, left column on desktop) */
  field: React.ReactNode;
  children: React.ReactNode;
  /**
   * "panel": the field stays put and the children manage their own scrolling
   * (the chat thread). "page": on phones the field scrolls away with the content.
   */
  mode: "panel" | "page";
  fieldLabel: string;
}

// Two-zone layout shared by the three tabs: the tab's denomination field and
// the paper work area. Phones stack them; desktop puts the field in a 400px column.
export default function PanelLayout({ field, children, mode, fieldLabel }: PanelLayoutProps) {
  const fieldBlock = (
    <div
      role="region"
      aria-label={fieldLabel}
      className="on-field bg-field text-on-accent px-5 pb-5 pt-3 lg:h-full lg:overflow-y-auto lg:px-8 lg:pb-8 lg:pt-8"
    >
      {field}
    </div>
  );

  if (mode === "panel") {
    return (
      <div className="flex h-full min-h-0 flex-col lg:grid lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="shrink-0 lg:h-full lg:min-h-0">{fieldBlock}</div>
        <div className="flex min-h-0 flex-1 flex-col lg:h-full">{children}</div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:overflow-hidden">
      <div className="lg:h-full lg:min-h-0">{fieldBlock}</div>
      <div className="lg:h-full lg:min-h-0 lg:overflow-y-auto">{children}</div>
    </div>
  );
}
