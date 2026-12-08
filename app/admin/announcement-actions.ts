"use server";

import { redirect } from "next/navigation";
import * as webpush from "web-push";
import { siteInfo } from "../../lib/site-info";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/*
 * Update 24: the administrator sends a notification to every device that
 * turned notifications on. Admin rights are checked in the database
 * (start_announcement and admin_push_targets refuse anyone else).
 * The secret key VAPID_PRIVATE_KEY lives only in .env.local and Vercel.
 */

function back(result: string): never {
  redirect(`/admin?sent=${encodeURIComponent(result)}#notifications`);
}

export async function sendAnnouncement(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim() || "/";
  const checked = formData.get("checked") === "true";

  if (!checked) back("Please tick the box first.");
  if (title.length < 3 || title.length > 60) back("The title must be 3 to 60 characters.");
  if (body.length < 3 || body.length > 180) back("The text must be 3 to 180 characters.");
  if (!/^\/[^\s]*$/.test(url) && !/^https:\/\/[^\s]+$/.test(url)) {
    back("The link must start with / (a page on our site) or https://");
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    back("Notifications are not set up yet: the two VAPID keys are missing in Vercel or .env.local.");
    return;
  }

  const supabase = await createAuthServerClient();
  const { data: announcementId, error: startError } = await supabase.rpc("start_announcement", {
    p_title: title,
    p_body: body,
    p_url: url,
  });
  if (startError || typeof announcementId !== "string") {
    back(startError?.message ?? "Could not start the announcement.");
    return;
  }

  const { data: targets, error: targetError } = await supabase.rpc("admin_push_targets");
  if (targetError) {
    back(targetError.message);
    return;
  }

  webpush.setVapidDetails(siteInfo.url, publicKey, privateKey);
  const payload = JSON.stringify({ title, body, url });
  const list = (targets ?? []) as { endpoint: string; p256dh: string; auth_secret: string }[];
  const gone: string[] = [];
  const problems: Record<string, number> = {};
  let delivered = 0;

  // Send in small groups so a big list does not overload the server.
  for (let i = 0; i < list.length; i += 50) {
    const group = list.slice(i, i + 50);
    const results = await Promise.allSettled(
      group.map((target) =>
        webpush.sendNotification(
          { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth_secret } },
          payload,
          { TTL: 60 * 60 * 24 * 3, urgency: "high" },
        ),
      ),
    );
    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        delivered += 1;
      } else {
        const reason = result.reason as { statusCode?: number; message?: string };
        const status = reason?.statusCode;
        // 404 / 410: that device turned notifications off or uninstalled.
        if (status === 404 || status === 410) gone.push(group[index].endpoint);
        const label = status ? `code ${status}` : (reason?.message ?? "unknown").slice(0, 60);
        problems[label] = (problems[label] ?? 0) + 1;
      }
    });
  }

  await supabase.rpc("finish_announcement", {
    p_id: announcementId,
    p_sent: list.length,
    p_delivered: delivered,
    p_gone: gone,
  });

  const problemText = Object.entries(problems)
    .map(([label, count]) => `${count} failed (${label})`)
    .join(", ");
  back(
    `Sent. Delivered to ${delivered} of ${list.length} devices.` +
      (problemText ? ` Problems: ${problemText}.` : "") +
      (gone.length ? ` Removed ${gone.length} old device(s).` : ""),
  );
}
