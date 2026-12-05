"use client";

import { useBackendLive } from "@/components/backend/BackendProvider";
import { Notice } from "@/components/ui/Form";
import { AdminPage } from "./ui";
import { LiveContent } from "./live/LiveContent";

export function AdminContent() {
  if (useBackendLive()) return <LiveContent />;
  return (
    <AdminPage title="Pages & text" intro="Change the words on your shop: the home page opening, the FAQ, the policy pages, the footer and the search suggestions.">
      <Notice tone="info">Your page text is saved in your Firebase database, so this page works once Firebase is connected. In this demo the pages show the text that comes with the shop.</Notice>
    </AdminPage>
  );
}
