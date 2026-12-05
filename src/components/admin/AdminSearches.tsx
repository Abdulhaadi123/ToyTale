"use client";

import { useBackendLive } from "@/components/backend/BackendProvider";
import { Notice } from "@/components/ui/Form";
import { AdminPage } from "./ui";
import { LiveSearches } from "./live/LiveSearches";

export function AdminSearches() {
  if (useBackendLive()) return <LiveSearches />;
  return (
    <AdminPage title="Searches" intro="What visitors typed into the search box, and which searches found nothing.">
      <Notice tone="info">Searches are saved in your Firebase database, so this page works once Firebase is connected. In this demo nothing is saved: searching only happens in the visitor&rsquo;s own browser.</Notice>
    </AdminPage>
  );
}
