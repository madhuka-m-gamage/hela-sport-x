import Link from "next/link";
import { deleteReview, replyToReview, reportReview, saveReview } from "../app/reviews/actions";
import { REPORT_REASONS, getListingReviews, summarise } from "../lib/reviews";
import ReviewNotice from "./review-notice";

/*
 * Update 60: reviews and ratings on a profile.
 * - logged-in people write one review each (stars + optional comment + a name to show)
 * - reviews go live at once; anyone logged in can report one; our team hides bad ones
 * - the profile's managers reply publicly but cannot review themselves
 * - reviews never change "Verified"
 */

const input = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm";

export function Stars({ value, size = "text-base" }: { value: number; size?: string }) {
  const full = Math.round(value);
  return (
    <span className={`${size} tracking-tight text-amber-500`} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(full)}
      <span className="text-slate-300">{"★".repeat(5 - full)}</span>
    </span>
  );
}

function day(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Colombo" });
}

export default async function ListingReviews({ listingId, slug, name }: { listingId: string | null; slug: string; name: string }) {
  if (!listingId) return null;
  const { available, reviews, mine, loggedIn, canManage } = await getListingReviews(listingId);
  if (!available) return null;
  const summary = summarise(reviews);
  const counts = [5, 4, 3, 2, 1].map((star) => ({ star, n: reviews.filter((r) => r.rating === star).length }));

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <h2 id="reviews-heading" className="font-display text-xl font-bold text-[#101B2D]">Reviews</h2>
      <ReviewNotice />

      {summary ? (
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <div>
            <p className="font-display text-4xl font-extrabold text-[#101B2D]">{summary.avg.toFixed(1)}</p>
            <Stars value={summary.avg} size="text-lg" />
            <p className="text-xs text-slate-500">{summary.count} review{summary.count === 1 ? "" : "s"}</p>
          </div>
          <ul className="min-w-[12rem] flex-1 space-y-1 text-xs text-slate-600">
            {counts.map(({ star, n }) => (
              <li key={star} className="flex items-center gap-2">
                <span className="w-6">{star}★</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(n / summary.count) * 100}%` }} />
                </span>
                <span className="w-6 text-right">{n}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-600">No reviews yet. Have you trained or played here? Be the first to share your experience.</p>
      )}

      {/* Write or edit */}
      {!loggedIn ? (
        <Link href={`/login?next=/directory/${slug}`} className="mt-5 inline-flex min-h-11 items-center rounded-2xl bg-[#FF8A36] px-5 text-sm font-bold text-[#101B2D]">
          Log in to write a review
        </Link>
      ) : canManage ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">You manage this profile, so you cannot review it. You can reply to reviews below.</p>
      ) : (
        <details className="mt-5 rounded-2xl border border-slate-200 p-4">
          <summary className="cursor-pointer text-sm font-bold text-[#101B2D]">{mine ? "Edit my review" : "Write a review"}</summary>
          {mine?.status === "HIDDEN" && (
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Our team hid your review because it did not follow the review rules. Others cannot see it.</p>
          )}
          <form action={saveReview} className="mt-3 space-y-3">
            <input type="hidden" name="listing_id" value={listingId} />
            <input type="hidden" name="slug" value={slug} />
            <fieldset>
              <legend className="text-sm font-bold text-slate-800">Your rating *</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {[5, 4, 3, 2, 1].map((star) => (
                  <label key={star} className="flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50">
                    <input type="radio" name="rating" value={star} required defaultChecked={mine?.rating === star} className="accent-amber-500" />
                    <span className="text-amber-500">{"★".repeat(star)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block text-sm font-bold text-slate-800">
              Your comment (optional, 10 to 1,000 letters)
              <textarea name="body" rows={4} maxLength={1000} defaultValue={mine?.body ?? ""} className={input} placeholder={`What was good, what could be better at ${name}?`} />
            </label>
            <label className="block text-sm font-bold text-slate-800">
              Name to show *
              <input name="shown_name" required minLength={2} maxLength={40} defaultValue={mine?.shown_name ?? ""} className={input} placeholder="For example: Kasun P." />
              <span className="mt-1 block text-xs font-normal text-slate-500">Shown with your review. You can use a first name and initial.</span>
            </label>
            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input type="checkbox" name="agree" value="yes" required className="mt-0.5" />
              <span>
                This is my own honest experience. No rude words, no phone numbers or personal details, and nobody paid me for it.{" "}
                <Link href="/terms#reviews" className="font-bold text-emerald-700 underline">Review rules</Link>
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800">
                {mine ? "Save changes" : "Post review"}
              </button>
            </div>
          </form>
          {mine && (
            <form action={deleteReview} className="mt-2">
              <input type="hidden" name="listing_id" value={listingId} />
              <input type="hidden" name="slug" value={slug} />
              <button type="submit" className="text-xs font-bold text-red-700 underline">Delete my review</button>
            </form>
          )}
        </details>
      )}

      {/* List */}
      {reviews.length > 0 && (
        <ul className="mt-6 divide-y divide-slate-100">
          {reviews.map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars value={r.rating} />
                <span translate="no" className="notranslate text-sm font-bold text-slate-900">{r.shown_name}</span>
                <span className="text-xs text-slate-500">
                  {day(r.created_at)}
                  {r.updated_at.slice(0, 16) !== r.created_at.slice(0, 16) && " (edited)"}
                </span>
                {r.mine && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">Your review</span>}
              </div>
              {r.body && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{r.body}</p>}

              {r.owner_reply && (
                <div className="mt-3 rounded-xl border-l-4 border-emerald-500 bg-emerald-50/60 p-3 text-sm">
                  <p className="text-xs font-bold text-emerald-900">Reply from the owner{r.owner_reply_at ? ` · ${day(r.owner_reply_at)}` : ""}</p>
                  <p className="mt-1 whitespace-pre-line leading-6 text-slate-700">{r.owner_reply}</p>
                </div>
              )}

              <div className="mt-2 flex flex-wrap gap-3">
                {canManage && (
                  <details>
                    <summary className="cursor-pointer text-xs font-bold text-emerald-700">{r.owner_reply ? "Edit reply" : "Reply"}</summary>
                    <form action={replyToReview} className="mt-2 space-y-2">
                      <input type="hidden" name="review_id" value={r.id} />
                      <input type="hidden" name="slug" value={slug} />
                      <textarea name="reply" rows={3} maxLength={1000} defaultValue={r.owner_reply ?? ""} className={input} placeholder="Thank the person or answer their point. Leave empty to remove your reply." />
                      <button type="submit" className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Save reply</button>
                    </form>
                  </details>
                )}
                {loggedIn && !r.mine && (
                  <details>
                    <summary className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-red-700">Report</summary>
                    <form action={reportReview} className="mt-2 space-y-2">
                      <input type="hidden" name="review_id" value={r.id} />
                      <input type="hidden" name="slug" value={slug} />
                      <select name="reason" required className={input} defaultValue="">
                        <option value="" disabled>Choose a reason</option>
                        {Object.entries(REPORT_REASONS).map(([value, text]) => (
                          <option key={value} value={value}>{text}</option>
                        ))}
                      </select>
                      <input name="message" maxLength={500} className={input} placeholder="Anything we should know? (optional)" />
                      <button type="submit" className="rounded-xl bg-red-700 px-3 py-2 text-xs font-bold text-white">Send report</button>
                    </form>
                  </details>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-5 text-xs leading-5 text-slate-500">
        Reviews are personal opinions of logged-in members, not checked by HELASPORTX. They never change a profile&apos;s
        verification, and no one can pay to add or remove a review.
      </p>
    </section>
  );
}
