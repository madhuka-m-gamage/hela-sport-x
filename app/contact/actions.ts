"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";
import { topicForSubject } from "../../lib/site-info";

function friendly(message: string) {
  if (message.includes("sender_email")) return "Please check your email address.";
  if (message.includes("sender_name")) return "Please write your name (at least 2 letters).";
  if (message.includes("message_check")) return "Please write a message (5 to 4,000 characters).";
  if (message.includes("subject_check")) return "The subject is too long.";
  if (message.length < 200 && !message.includes("_check")) return message;
  return "The message could not be sent. Please check the form and try again.";
}

/* Saves a contact form message. Only the administrator can read it. */
export async function sendContactMessage(formData: FormData) {
  const subject = String(formData.get("subject") ?? "").slice(0, 200);
  // Hidden field that people never see; simple robots fill it in.
  if (String(formData.get("website") ?? "") !== "") redirect("/contact?sent=1");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("send_contact_message", {
    p_data: {
      topic: topicForSubject(subject),
      sender_name: String(formData.get("name") ?? ""),
      sender_email: String(formData.get("email") ?? ""),
      subject,
      message: String(formData.get("message") ?? ""),
      page: String(formData.get("page") ?? "").slice(0, 300),
    },
  });
  if (error) {
    const params = new URLSearchParams({
      error: friendly(error.message),
      subject,
      message: String(formData.get("message") ?? "").slice(0, 3000),
    });
    redirect(`/contact?${params.toString()}`);
  }
  redirect("/contact?sent=1");
}

/*
 * Update 65: "Report a problem" box inside games and pages. Same table and
 * the same checks as the contact form, but it answers the box instead of
 * opening another page, so the player stays in the game.
 */
export async function sendProblemReport(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  page: string;
  website?: string;
}): Promise<{ ok: boolean; error?: string }> {
  // Hidden field that people never see; simple robots fill it in.
  if ((input.website ?? "") !== "") return { ok: true };
  const subject = String(input.subject ?? "").slice(0, 200);
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("send_contact_message", {
    p_data: {
      topic: topicForSubject(subject),
      sender_name: String(input.name ?? "").slice(0, 120),
      sender_email: String(input.email ?? "").slice(0, 200),
      subject,
      message: String(input.message ?? "").slice(0, 4000),
      page: String(input.page ?? "").slice(0, 300),
    },
  });
  if (error) return { ok: false, error: friendly(error.message) };
  return { ok: true };
}
