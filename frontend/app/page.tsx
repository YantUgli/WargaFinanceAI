"use client";

import React, { useEffect, useState } from "react";
import ChatInterface from "../features/chat/ChatInterface";
import DashboardUI from "../features/dashboard/DashboardUI";
import EducationList from "../features/education/EducationList";
import LandingPage from "../features/landing/LandingPage";
import WorkspaceShell, { type WorkspaceTab } from "../features/workspace/WorkspaceShell";
import { useChatStore } from "../features/chat/chatStore";
import { isDemoAccount } from "@/lib/userStorage";

export default function Home() {
  const { user, isHydrated, loadData, logoutUser } = useChatStore();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("catat");

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Until local storage is read, show the bare paper ground (no fake loader)
  if (!isHydrated) {
    return <div className="min-h-dvh bg-surface" aria-busy="true" />;
  }

  if (!user) {
    return <LandingPage />;
  }

  return (
    <WorkspaceShell
      user={user}
      isDemo={isDemoAccount(user.email)}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={() => {
        setActiveTab("catat");
        logoutUser();
      }}
    >
      {activeTab === "catat" && <ChatInterface />}
      {activeTab === "bukukas" && <DashboardUI />}
      {activeTab === "belajar" && <EducationList />}
    </WorkspaceShell>
  );
}
