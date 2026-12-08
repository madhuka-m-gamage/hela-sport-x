import {
  categoryLabels,
  profileKindLabel,
  type ProviderApplication,
} from "../lib/provider-applications";
import { profileCompleteness } from "../lib/profile-details";
import ProfileSections from "./profile-sections";

/** Update 26: "Complete your profile" bar with what is still missing. */
export function CompletenessBar({ application: a }: { application: ProviderApplication }) {
  const { percent, missing } = profileCompleteness(a);
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex items-center justify-between text-sm font-bold text-emerald-900">
        <span>Profile complete</span>
        <span>{percent}%</span>
      </div>
      <div
        className="mt-2 h-3 overflow-hidden rounded-full bg-white"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile complete"
      >
        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
      </div>
      {missing.length > 0 ? (
        <p className="mt-2 text-sm leading-6 text-emerald-900">
          Still to add: {missing.join(", ")}.
        </p>
      ) : (
        <p className="mt-2 text-sm text-emerald-900">Everything is filled in. Well done.</p>
      )}
    </div>
  );
}

/** How the profile will look in the directory once approved. */
export default function ApplicationPreview({
  application: a,
}: {
  application: ProviderApplication;
}) {
  const labels = categoryLabels(a.category_id, a.subcategory_id);
  const contacts = [
    ["Address", a.address],
    ["Phone", a.public_phone],
    ["Email", a.public_email],
    ["Website", a.website_url],
    ["WhatsApp", a.whatsapp_number],
    ["Facebook", a.facebook_url],
    ["Instagram", a.instagram_url],
    ["Opening hours", a.opening_hours],
  ].filter(([, value]) => value);

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">Self-reported</span>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-800">Not checked</span>
      </div>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-700">
        {profileKindLabel(a.profile_kind)}
      </p>
      <h2 className="mt-1 text-2xl font-black tracking-tight">
        {a.name ?? "Name not filled in"}
      </h2>
      {a.sport_or_service && (
        <p className="mt-2 text-slate-600">{a.sport_or_service}</p>
      )}
      {(labels.category || labels.subcategory) && (
        <p className="mt-3 text-sm font-semibold text-emerald-800">
          {[labels.category, labels.subcategory].filter(Boolean).join(" · ")}
        </p>
      )}
      {a.description && (
        <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-700">
          {a.description}
        </p>
      )}
      <p className="mt-4 text-sm text-slate-600">
        {[a.city, a.district, a.province && `${a.province} Province`]
          .filter(Boolean)
          .join(", ") || "Location not filled in"}
      </p>
      <ProfileSections details={a.details} />
      {contacts.length > 0 && (
        <dl className="mt-5 space-y-1 border-t border-slate-100 pt-4 text-sm">
          {contacts.map(([label, value]) => (
            <div key={label}>
              <dt className="inline font-semibold text-slate-800">{label}: </dt>
              <dd className="inline break-all text-slate-600">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
        Source: {a.source_url ? (
          <span className="break-all">provider&apos;s own page ({a.source_url})</span>
        ) : (
          "not filled in"
        )}
      </p>
    </article>
  );
}
