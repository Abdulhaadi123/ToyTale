"use client";

import { useBackendLive } from "@/components/backend/BackendProvider";
import { Notice } from "@/components/ui/Form";
import { AdminPage } from "./ui";
import { LiveMessages } from "./live/LiveMessages";

export function AdminMessages() {
  if (useBackendLive()) return <LiveMessages />;
  return (
    <AdminPage title="Messages" intro="Everything sent from the contact form.">
      <Notice tone="info">Messages from the contact form are saved in your Firebase database, so this page works once Firebase is connected. In this demo the contact form only passes them on if a webhook is set.</Notice>
    </AdminPage>
  );
}
