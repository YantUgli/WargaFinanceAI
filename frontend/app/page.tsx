"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ChatInterface from "../features/chat/ChatInterface";
import DashboardUI from "../features/dashboard/DashboardUI";
import EducationList from "../features/education/EducationList";
import LandingPage from "../features/landing/LandingPage";
import WorkspaceShell, { type WorkspaceTab } from "../features/workspace/WorkspaceShell";
import { useChatStore } from "../features/chat/chatStore";
import { homeRouteForRole } from "@/lib/roleRoutes";

export default function Home() {
  const router = useRouter();
  const { user, isHydrated, loadData, startDemo, logoutUser } = useChatStore();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("catat");

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!isHydrated) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "empty") {
      // Test-only entry point for Playwright specs that start from an empty ledger
      startDemo({ empty: true });
      setActiveTab("catat");
      window.history.replaceState(null, "", "/");
    }
  }, [isHydrated, startDemo]);

  useEffect(() => {
    if (isHydrated && user && !user.isDemo && user.role !== "pemilik") {
      router.replace(homeRouteForRole(user.role));
    }
  }, [isHydrated, user, router]);

  // Until local storage / auth state is read, show the bare paper ground (no fake loader)
  if (!isHydrated) {
    return <div className="min-h-dvh bg-surface" aria-busy="true" />;
  }

  if (!user) {
    return <LandingPage />;
  }

  if (!user.isDemo && user.role !== "pemilik") {
    return <div className="min-h-dvh bg-surface" aria-busy="true" />;
  }

  return (
    <WorkspaceShell
      user={user}
      isDemo={user.isDemo}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={async () => {
        await logoutUser();
        setActiveTab("catat");
        router.refresh();
      }}
    >
      {activeTab === "catat" && <ChatInterface />}
      {activeTab === "bukukas" && <DashboardUI />}
      {activeTab === "belajar" && <EducationList />}
    </WorkspaceShell>
  );
}
