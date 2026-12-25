import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, Droplets, Plug, ShieldCheck, Star, Wrench } from "lucide-react";
import ServiceDetailAddToCart from "@/components/custom/ServiceDetailAddToCart";
import Footer from "@/components/custom/footer";
import BrandsStrip from "@/components/custom/BrandsStrip";
import OurProfessionals from "@/components/custom/OurProfessionals";
import ReviewsSection from "@/components/custom/seo/ReviewsSection";
import FaqList from "@/components/custom/seo/FaqList";
import JsonLd from "@/components/custom/seo/JsonLd";
import { CATEGORY_LABELS, type ApplianceCategoryValue } from "@/constants/appliances";
import { knowledgeFor } from "@/content/applianceKnowledge";
import { stepsFor } from "@/content/serviceSteps";
import { CATEGORY_CONTENT, buildFaqs } from "@/constants/seoContent";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { getStorefrontAreas, getStorefrontReviews, getStorefrontServices, getStorefrontTechnicians } from "@/lib/storefront";
import { groupPriceLabel, groupServices, ratingKey, type ServiceGroup } from "@/lib/serviceGroups";
import { rupees } from "@/lib/money";
import { isRepair } from "@/constants/problems";
import { durationRange } from "@/lib/words";

const FALLBACK_IMAGE = "/service_half1.jpeg";

type Props = { params: Promise<{ id: string }> };

async function loadGroup(id: string): Promise<{ group: ServiceGroup; allGroups: ServiceGroup[] } | null> {
  const services = await getStorefrontServices();
  const allGroups = groupServices(services);
  const group = allGroups.find((g) => g.serviceIds.includes(id));
  return group ? { group, allGroups } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await loadGroup((await params).id);
  if (!data) return {};
  const { group } = data;
  return {
    title: `${group.serviceType} (${group.subTypes.join(" / ")})`,
    description: `${group.serviceType} for ${CATEGORY_LABELS[group.category]} at home. ${groupPriceLabel(group.prices)}${
      group.warrantyDays > 0 ? `, ${group.warrantyDays}-day guarantee` : ""
    }. Book online and track your booking with your mobile number.`,
  };
}

export default async function ServiceDetailsPage({ params }: Props) {
  const { id } = await params;
  const data = await loadGroup(id);
  if (!data) notFound();
  const { group } = data;

  const [areas, reviewsData, technicians] = await Promise.all([getStorefrontAreas(), getStorefrontReviews(), getStorefrontTechnicians()]);

  const pricesVary = !group.prices.every((p) => p === group.prices[0]);
  const categoryReviews = reviewsData.reviews.filter((r) => r.applianceCategory === group.category);
  const categorySummary = reviewsData.byCategory[group.category] ?? { count: 0, average: 0 };
  const rating = reviewsData.byService[ratingKey(group.category, group.serviceType)];
  const time = durationRange(group.durations);
  const categoryTechnicians = technicians.filter((t) => t.specializations.includes(group.category));
  const content = CATEGORY_CONTENT[group.category];
  const where = areas.map((a) => a.district).join(" & ") || "your area";
  const faqs = buildFaqs(
    where,
    areas.map((a) => a.district),
    group.category,
  );
  const info = knowledgeFor(group.category)?.services[group.serviceType];
  const baseSteps = stepsFor(group.serviceType);
  // The guarantee is part of the last step, with the days set on the service itself.
  const steps =
    group.warrantyDays > 0
      ? baseSteps.map((s, i) =>
          i === baseSteps.length - 1
            ? { ...s, title: "Test and guarantee", text: `${s.text} Your ${group.warrantyDays}-day guarantee starts once the work is done.` }
            : s,
        )
      : baseSteps;
  const isWallMounted = (["AC", "GEYSER"] as ApplianceCategoryValue[]).includes(group.category);

  return (
    <>
      <main className="sections">
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "Home", path: "/home" },
            { name: CATEGORY_LABELS[group.category], path: "/home#services" },
            { name: group.serviceType, path: `/services/${group.serviceIds[0]}` },
          ])}
        />
        <JsonLd data={faqJsonLd(faqs)} />

        <div className="mx-auto w-full max-w-xl px-3 sm:px-4 lg:max-w-6xl lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted-foreground">
            <Link href="/home" className="hover:underline">
              Home
            </Link>{" "}
            /{" "}
            <Link href={`/home?appliance=${group.category.toLowerCase()}#services`} className="hover:underline">
              {CATEGORY_LABELS[group.category]}
            </Link>{" "}
            / <span>{group.serviceType}</span>
          </nav>

          <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100">
              <Image src={group.image || FALLBACK_IMAGE} alt="" fill sizes="(max-width: 640px) 100vw, 600px" className="object-cover" priority />
            </div>

            <div className="mt-4 lg:mt-0">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{CATEGORY_LABELS[group.category]}</span>
              <h1 className="text-xl font-bold leading-tight text-slate-900 sm:text-2xl lg:text-3xl">
                {group.serviceType}
                {group.subTypes.length === 1 && <span className="font-normal text-muted-foreground"> ({group.subTypes[0]})</span>}
              </h1>

              {rating && (
                <div className="mt-1 flex items-center gap-1">
                  <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" aria-hidden="true" />
                  <span className="text-sm font-semibold text-slate-700">{rating.average.toFixed(1)}</span>
                  <span className="text-sm text-muted-foreground">
                    ({rating.count} {rating.count === 1 ? "review" : "reviews"})
                  </span>
                </div>
              )}

              {time && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  About {time}
                </p>
              )}

              {/* When the types cost different amounts, each price is on its own box below instead. */}
              {!pricesVary && <p className="mt-2 text-2xl font-bold text-slate-900">{rupees(group.prices[0])}</p>}

              {group.desc.length > 0 && (
                <ul className="mt-3 grid gap-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  {group.desc.map((line) => (
                    <li key={line} className="flex items-start gap-2 text-sm leading-snug text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}

              {isRepair(group.serviceType) && (
                <p className="mt-3 text-sm text-slate-700">
                  This price is the visit fee. If we do the repair, it is taken off your final bill. If you say no to the repair, you pay only this.
                </p>
              )}

              <div className="mt-4">
                <ServiceDetailAddToCart group={group} serviceId={id} />
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto grid w-full max-w-xl gap-8 px-3 sm:px-4 lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-10 lg:px-8">
          <section aria-labelledby="process-heading">
            <h2 id="process-heading" className="section-title">
              Our process
            </h2>
            <ol className="mt-4">
              {steps.map((step, i) => (
                <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < steps.length - 1 && <span className="absolute bottom-1 left-[13px] top-8 w-0.5 bg-slate-200" aria-hidden="true" />}
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-900"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <h3 className="font-semibold text-slate-900">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.text}</p>
                    {step.photo && (
                      <div className="relative mt-3 aspect-[16/9] w-full overflow-hidden rounded-xl bg-slate-100">
                        <Image src={step.photo} alt="" fill sizes="(max-width: 1024px) 100vw, 520px" className="object-cover" />
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="grid gap-8">
            {group.warrantyDays > 0 && (
              <section>
                <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                  <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-emerald-900">{group.warrantyDays}-day guarantee</p>
                    <p className="mt-0.5 text-sm text-emerald-800">
                      If the same issue comes back within {group.warrantyDays} days, we&apos;ll fix it again at no extra charge.{" "}
                      <Link href="/guarantee-terms" className="font-medium underline">
                        See full guarantee terms
                      </Link>
                      .
                    </p>
                  </div>
                </div>
              </section>
            )}
            <section aria-labelledby="need-heading">
              <h2 id="need-heading" className="section-title">
                What we&apos;ll need from you
              </h2>
              <div className={`mt-4 grid gap-2 text-center ${isWallMounted ? "grid-cols-3" : "grid-cols-2"}`}>
                <div className="rounded-xl border border-slate-100 bg-white p-3">
                  <Plug className="mx-auto h-5 w-5 text-blue-700" aria-hidden="true" />
                  <p className="mt-1 text-xs text-slate-700">Power point access</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-white p-3">
                  <Droplets className="mx-auto h-5 w-5 text-blue-700" aria-hidden="true" />
                  <p className="mt-1 text-xs text-slate-700">Clear access to the appliance</p>
                </div>
                {isWallMounted && (
                  <div className="rounded-xl border border-slate-100 bg-white p-3">
                    <Wrench className="mx-auto h-5 w-5 text-blue-700" aria-hidden="true" />
                    <p className="mt-1 text-xs text-slate-700">A ladder, for wall-mounted units</p>
                  </div>
                )}
              </div>
            </section>
            <section aria-labelledby="note-heading">
              <h2 id="note-heading" className="text-sm font-semibold text-slate-500">
                Please note
              </h2>
              <ul className="mt-2 grid gap-1 text-xs text-muted-foreground">
                {group.warrantyDays > 0 && <li>• The guarantee covers our work and the parts we supply, not parts you buy yourself.</li>}
                {info?.notes.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
                {!info && <li>• The exact repair cost depends on what the technician finds. You&apos;ll be told before any paid work starts.</li>}
              </ul>
            </section>
          </div>
        </div>

        <BrandsStrip />
        <OurProfessionals technicians={categoryTechnicians} />
        <FaqList faqs={faqs} />
        <ReviewsSection reviews={categoryReviews} summary={categorySummary} heading={`${CATEGORY_LABELS[group.category]} customer reviews`} />
      </main>
      <Footer />
    </>
  );
}
