import Link from "next/link";
import { saveApplication } from "../app/account/profile/actions";
import { locationOptions } from "../data/directory-options";
import { categories } from "../data/taxonomy";
import { sectionsFor } from "../lib/profile-details";
import ProfileSectionsFields from "./profile-sections-fields";
import {
  profileKinds,
  type ProviderApplication,
} from "../lib/provider-applications";


const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";
const labelClass = "block text-sm font-bold text-slate-800";
const hintClass = "mt-1 text-xs leading-5 text-slate-500";

function Required() {
  return <span className="text-red-600"> *</span>;
}

/**
 * The profile form. Works without JavaScript: a normal form that posts to
 * a server action. Saving always creates or updates a DRAFT; sending for
 * review is a separate step on the preview page.
 */
export default function ProviderApplicationForm({
  application,
  error,
}: {
  application?: ProviderApplication | null;
  error?: string | null;
}) {
  const a = application;
  const details = a?.details ?? {};
  const sections = sectionsFor(a?.profile_kind ?? null);
  const categoryValue = a?.category_id
    ? `${a.category_id}|${a.subcategory_id ?? ""}`
    : "";
  const locationValue = a?.district ? `${a.province ?? ""}|${a.district}` : "";

  return (
    <form action={saveApplication} className="space-y-7">
      {a && <input type="hidden" name="id" value={a.id} />}

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <fieldset className="space-y-5">
        <legend className="text-lg font-extrabold">1. About you</legend>

        <div>
          <span className={labelClass}>
            Are you an individual or an organisation?
            <Required />
          </span>
          <div className="mt-2 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="provider_type"
                value="INDIVIDUAL"
                defaultChecked={a?.provider_type === "INDIVIDUAL"}
              />
              Individual (for example a coach)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="provider_type"
                value="ORGANISATION"
                defaultChecked={a?.provider_type === "ORGANISATION"}
              />
              Organisation or business
            </label>
          </div>
        </div>

        <label className="block">
          <span className={labelClass}>
            What best describes you?
            <Required />
          </span>
          <select name="profile_kind" defaultValue={a?.profile_kind ?? ""} className={inputClass}>
            <option value="">Choose one…</option>
            {profileKinds.map((kind) => (
              <option key={kind.value} value={kind.value}>
                {kind.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={labelClass}>
            Name shown in the directory
            <Required />
          </span>
          <input
            name="name"
            maxLength={120}
            defaultValue={a?.name ?? ""}
            placeholder="For example: Kandy Swim Academy, or your full name"
            className={inputClass}
          />
        </label>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-extrabold">2. What you offer</legend>

        <label className="block">
          <span className={labelClass}>
            Category
            <Required />
          </span>
          <select name="category" defaultValue={categoryValue} className={inputClass}>
            <option value="">Choose the closest match…</option>
            {categories.map((category) => (
              <optgroup key={category.id} label={category.name}>
                <option value={`${category.id}|`}>
                  {category.name} (general)
                </option>
                {category.subcategories.map((subcategory) => (
                  <option key={subcategory.id} value={`${category.id}|${subcategory.id}`}>
                    {subcategory.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={labelClass}>Sport or service</span>
          <input
            name="sport_or_service"
            maxLength={120}
            defaultValue={a?.sport_or_service ?? ""}
            placeholder="For example: Swimming lessons, Cricket coaching, Physiotherapy"
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Short description</span>
          <textarea
            name="description"
            maxLength={1500}
            rows={5}
            defaultValue={a?.description ?? ""}
            placeholder="What you offer, who it is for, your experience or qualifications."
            className={inputClass}
          />
          <p className={hintClass}>Up to 1,500 characters. Please do not include prices that may change.</p>
        </label>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-extrabold">3. Where you are</legend>

        <label className="block">
          <span className={labelClass}>
            District
            <Required />
          </span>
          <select name="location" defaultValue={locationValue} className={inputClass}>
            <option value="">Choose your district…</option>
            {locationOptions.map((option) => (
              <optgroup key={option.province} label={`${option.province} Province`}>
                {option.districts.map((district) => (
                  <option key={district} value={`${option.province}|${district}`}>
                    {district}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Town or city</span>
            <input name="city" maxLength={80} defaultValue={a?.city ?? ""} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Address (optional)</span>
            <input name="address" maxLength={200} defaultValue={a?.address ?? ""} className={inputClass} />
            <p className={hintClass}>Only a business address. Never a home address.</p>
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-extrabold">4. Public contact details</legend>
        <p className="-mt-2 text-sm text-slate-600">
          These will be shown publicly on your profile. Use business contacts only.
        </p>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Phone</span>
            <input name="public_phone" maxLength={20} defaultValue={a?.public_phone ?? ""} placeholder="+94 77 123 4567" className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Email</span>
            <input name="public_email" type="email" maxLength={120} defaultValue={a?.public_email ?? ""} className={inputClass} />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>Website (optional)</span>
          <input name="website_url" type="url" maxLength={300} defaultValue={a?.website_url ?? ""} placeholder="https://" className={inputClass} />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>WhatsApp number (optional)</span>
            <input name="whatsapp_number" type="tel" maxLength={20} defaultValue={a?.whatsapp_number ?? ""} placeholder="+94 77 123 4567" className={inputClass} />
            <p className={hintClass}>
              Adds a &quot;Chat on WhatsApp&quot; button. Use a business number, with +94.
            </p>
          </label>
          <label className="block">
            <span className={labelClass}>Opening hours (optional)</span>
            <input name="opening_hours" maxLength={200} defaultValue={a?.opening_hours ?? ""} placeholder="Mon to Sat 6 am to 9 pm, Sun closed" className={inputClass} />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Facebook page (optional)</span>
            <input name="facebook_url" type="url" maxLength={300} defaultValue={a?.facebook_url ?? ""} placeholder="https://www.facebook.com/your-page" className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Instagram (optional)</span>
            <input name="instagram_url" type="url" maxLength={300} defaultValue={a?.instagram_url ?? ""} placeholder="https://www.instagram.com/your-page" className={inputClass} />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>
            Your public page (website or Facebook/Instagram page)
            <Required />
          </span>
          <input name="source_url" type="url" maxLength={300} defaultValue={a?.source_url ?? ""} placeholder="https://facebook.com/your-page" className={inputClass} />
          <p className={hintClass}>
            Every listing on HELASPORTX links to a public source. For your profile,
            the source is your own page, so visitors (and our team) can check it.
          </p>
        </label>
      </fieldset>

      {/* Update 26: profile sections */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-extrabold">5. Profile sections (optional, but they help people choose you)</legend>
        <p className={hintClass}>
          Fill in what fits your profile. Empty parts are not shown. Open a
          box to add details.
        </p>

        <ProfileSectionsFields details={details} sections={sections} />
      </fieldset>

      <fieldset className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <legend className="px-1 text-lg font-extrabold">6. Please confirm<Required /></legend>
        {[
          ["confirms_adult", a?.confirms_adult, "I am 18 years old or older."],
          ["confirms_authorised", a?.confirms_authorised, "I am this person, or I am allowed to represent this organisation or business."],
          ["consents_public_display", a?.consents_public_display, "I agree that the details above may be shown publicly on HELASPORTX."],
          ["accepts_terms", a?.accepts_terms, "I accept the terms of use and the privacy policy."],
        ].map(([name, checked, label]) => (
          <label key={name as string} className="flex items-start gap-3 text-sm text-slate-700">
            <input type="checkbox" name={name as string} value="true" defaultChecked={Boolean(checked)} className="mt-1" />
            <span>{label as string}</span>
          </label>
        ))}
        <p className="text-xs text-slate-500">
          Read the{" "}
          <Link className="font-semibold text-emerald-700 underline" href="/terms">terms of use</Link>{" "}
          and{" "}
          <Link className="font-semibold text-emerald-700 underline" href="/privacy">privacy policy</Link>.
        </p>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-900"
        >
          Save and preview
        </button>
        <span className="text-xs text-slate-500">
          Nothing is sent yet. You can check the preview first.
        </span>
      </div>
    </form>
  );
}
