"use client";

import { useBackendLive } from "@/components/backend/BackendProvider";
import { Notice } from "@/components/ui/Form";
import { AdminPage } from "./ui";
import { LiveSettings } from "./live/LiveSettings";

export function AdminSettings() {
  const live = useBackendLive();
  if (live) return <LiveSettings />;
  return (
    <AdminPage title="Store settings" intro="Your contact details, delivery prices, return window and bank account.">
      <Notice tone="info">Store settings are saved in your Firebase database, so they are available once Firebase is connected. In this demo the shop uses the sample details that come with the site. The Firebase setup guide explains how to switch it on.</Notice>
    </AdminPage>
  );
}
