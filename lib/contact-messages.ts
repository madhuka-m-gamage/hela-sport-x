import { createAuthServerClient } from "./supabase/auth-server";

export type ContactMessage = {
  id: string;
  topic: string;
  sender_name: string;
  sender_email: string;
  subject: string | null;
  message: string;
  status: "NEW" | "HANDLED";
  created_at: string;
};

export const topicLabels: Record<string, string> = {
  GENERAL: "General",
  MISTAKE: "Mistake in a listing",
  REMOVAL: "Removal request",
  CLAIM: "Claim question",
  PRIVACY: "Privacy request",
  TRANSLATION: "Translation",
  PARTNERSHIP: "Partnership",
  OTHER: "Other",
};

/** Newest messages first. Empty for anyone who is not an administrator. */
export async function getContactMessagesForAdmin(): Promise<ContactMessage[]> {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("contact_messages")
    .select("id, topic, sender_name, sender_email, subject, message, status, created_at")
    .order("status", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as ContactMessage[];
}
