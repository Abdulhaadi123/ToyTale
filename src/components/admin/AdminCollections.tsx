"use client";

import { useBackendLive } from "@/components/backend/BackendProvider";
import { Notice } from "@/components/ui/Form";
import { AdminPage } from "./ui";
import { LiveCollections } from "./live/LiveCollections";

export function AdminCollections() {
  if (useBackendLive()) return <LiveCollections />;
  return (
    <AdminPage title="Collections" intro="Hand-picked sets of toys, like “The Builders” or a gift guide.">
      <Notice tone="info">Your collections are saved in your Firebase database, so you can add and edit them once Firebase is connected. In this demo the shop shows the collections that come with it.</Notice>
    </AdminPage>
  );
}
