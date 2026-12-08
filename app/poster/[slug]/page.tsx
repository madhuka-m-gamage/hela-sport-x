import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import QRCode from "qrcode";
import PrintButton from "../../../components/print-button";
import { getListingDetail } from "../../../lib/directory-data";
import { siteInfo } from "../../../lib/site-info";

export const metadata: Metadata = {
  title: "QR poster",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ slug: string }> };

/* Update 27: a printable A4 poster with a QR code to the profile. */
async function Poster({ params }: Props) {
  const { slug } = await params;
  const detail = await getListingDetail(slug);
  if (!detail) notFound();
  const url = `${siteInfo.url}/directory/${slug}?from=poster`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#052e16", light: "#ffffff" } });

  return (
    <>
      <div className="mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-slate-600">Print on A4 and put it at your reception or notice board.</p>
        <PrintButton />
      </div>
      <article className="mx-auto flex aspect-[210/297] max-w-[210mm] flex-col items-center justify-between rounded-3xl border border-slate-200 bg-white p-[12mm] text-center print:rounded-none print:border-0">
        <div>
          <p className="text-sm font-extrabold uppercase tracking-[0.3em] text-emerald-700">HELASPORTX</p>
          <h1 className="mt-6 font-display text-5xl font-bold leading-tight text-slate-950">{detail.profile.name}</h1>
          <p className="mt-6 text-2xl font-semibold text-slate-700">Follow us for classes, news and group activities</p>
          <p className="mt-2 text-xl text-slate-600" lang="si">අපිව follow කරන්න</p>
        </div>
        <div className="w-[95mm] max-w-full" aria-label={`QR code to ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <div>
          <p className="text-xl font-bold text-slate-900">Scan with your phone camera, then tap &quot;Follow&quot;</p>
          <p className="mt-3 break-all text-sm text-slate-500">{siteInfo.url.replace(/^https?:\/\//, "")}/directory/{slug}</p>
        </div>
      </article>
    </>
  );
}

export default function PosterPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-100 px-5 py-10 print:bg-white print:p-0">
      <Suspense fallback={<p className="text-center text-sm text-slate-500">Making your poster…</p>}>
        <Poster {...props} />
      </Suspense>
    </main>
  );
}
