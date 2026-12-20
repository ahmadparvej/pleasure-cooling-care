"use client";
import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdmin } from "@/components/custom/admin/AdminContext";
import { useApi, useSave } from "@/components/custom/data/useApi";
import { useZodForm } from "@/components/custom/data/useZodForm";
import { ApiError } from "@/components/custom/data/api";
import Field from "@/components/custom/admin/Field";
import { ListSkeleton, PageTitle, Panel } from "@/components/custom/admin/ui";
import { APPLIANCE_CATEGORIES, CATEGORY_LABELS, type ApplianceCategoryValue } from "@/constants/appliances";
import { MAX_BOOKING_DAYS_AHEAD, MIN_LEAD_MINUTES, TIME_SLOTS } from "@/constants/booking";
import { BookingInputSchema } from "@/schema/booking";
import { normalizeIndianMobile } from "@/lib/phone";
import { addDaysToDateString, istDateString, istMinutesOfDay, slotToMinutes } from "@/lib/time";
import type { ServiceItem } from "@/types/service";
import type { AdminAreaItem } from "@/lib/domain/serviceAreas";

// Slots still bookable on a day. Today, only ones far enough ahead.
const slotsFor = (date: string) =>
  date === istDateString() ? TIME_SLOTS.filter((t) => slotToMinutes(t) >= istMinutesOfDay() + MIN_LEAD_MINUTES) : [...TIME_SLOTS];

const selectClass = "h-11 w-full rounded-md border bg-background px-3 text-sm";

// A booking for a customer who phoned. It follows the same rules as the website, and the customer gets the usual message.
export default function NewBookingPage() {
  const { data: services } = useApi<ServiceItem[]>("/api/services", { fail: "Could not load services and cities" });
  const { data: areas } = useApi<AdminAreaItem[]>("/api/service-areas?all=true", { fail: "Could not load services and cities" });
  if (!services || !areas) return <ListSkeleton rows={3} />;
  return <NewBookingForm services={services} areas={areas.filter((a) => a.isActive)} />;
}

const newKey = () => `admin-${crypto.randomUUID()}`;

function NewBookingForm({ services, areas }: { services: ServiceItem[]; areas: AdminAreaItem[] }) {
  const router = useRouter();
  const { cityId } = useAdmin();
  const today = istDateString();

  // The service is picked in three steps: appliance, its type, then the service.
  const typesOf = (c: ApplianceCategoryValue) => Array.from(new Set(services.filter((s) => s.applianceCategory === c).map((s) => s.applianceSubType)));
  const servicesOf = (c: ApplianceCategoryValue, type: string) => services.filter((s) => s.applianceCategory === c && s.applianceSubType === type);
  const categories = APPLIANCE_CATEGORIES.filter((c) => services.some((s) => s.applianceCategory === c));
  const [category, setCategory] = useState<ApplianceCategoryValue>(categories[0] ?? "AC");
  const subTypes = typesOf(category);
  const [subType, setSubType] = useState(subTypes[0] ?? "");
  const options = servicesOf(category, subType);

  // Start on the first day that still has a bookable slot.
  const firstDay = slotsFor(today).length ? today : addDaysToDateString(today, 1);
  const form = useZodForm(BookingInputSchema, {
    customerName: "",
    mobile: "",
    serviceId: options[0]?.id ?? "",
    serviceAreaId: (areas.find((a) => a.id === cityId) ?? areas[0])?.id ?? "",
    town: "",
    pincode: "",
    streetAddress: "",
    date: firstDay,
    time: slotsFor(firstDay)[0],
  });
  const serviceId = form.watch("serviceId");
  const slots = slotsFor(form.watch("date"));
  const chosen = services.find((s) => s.id === serviceId);

  const pickType = (c: ApplianceCategoryValue, type: string) => {
    setCategory(c);
    setSubType(type);
    form.setValue("serviceId", servicesOf(c, type)[0]?.id ?? "");
  };
  // Changing the day keeps the time valid.
  const keepTimeValid = () => {
    const open = slotsFor(form.getValues("date"));
    if (!open.some((t) => t === form.getValues("time"))) form.setValue("time", open[0]);
  };

  // The same key goes out again after a lost connection, so a booking that did arrive is not made twice.
  const key = useRef(newKey());
  const save = useSave<{ id: string; bookingRef: string }>({
    fail: "Could not create the booking",
    leaves: true,
    onDone: (b) => {
      toast.success(`Booking ${b.bookingRef} created`);
      router.push(`/admin/bookings/${b.id}`);
    },
    onFail: (message, problem) => {
      if (problem instanceof ApiError && problem.status >= 400 && problem.status < 500) key.current = newKey();
      toast.error(message);
    },
  });
  const saving = save.saving || save.saved;
  const submit = form.handleSubmit((v) => save.send("POST", "/api/admin/bookings", { ...v, idempotencyKey: key.current }));

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl pb-20" noValidate>
      <Link href="/admin/bookings" className="mb-1 inline-flex items-center gap-1 text-sm text-blue-700">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Bookings
      </Link>
      <PageTitle title="New booking" sub="For a customer who phoned. They will get the usual confirmation message." />

      <div className="grid gap-3">
        <Panel title="Customer">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="nb-name" label="Name" error={form.error("customerName")}>
              <Input className="h-11" maxLength={80} autoComplete="off" {...form.bind("nb-name", "customerName")} />
            </Field>
            <Field id="nb-mobile" label="Mobile number" error={form.error("mobile")}>
              <Input
                type="tel"
                inputMode="numeric"
                className="h-11"
                autoComplete="off"
                {...form.bind("nb-mobile", "mobile", { setValueAs: normalizeIndianMobile })}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Service">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="nb-cat" label="Appliance">
              <select
                id="nb-cat"
                className={selectClass}
                value={category}
                onChange={(e) => {
                  const c = e.target.value as ApplianceCategoryValue;
                  pickType(c, typesOf(c)[0] ?? "");
                }}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="nb-sub" label="Type">
              <select id="nb-sub" className={selectClass} value={subType} onChange={(e) => pickType(category, e.target.value)}>
                {subTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field
                id="nb-service"
                label="Service"
                error={form.error("serviceId")}
                hint={chosen ? `₹${chosen.price}${chosen.warrantyDurationDays ? ` · ${chosen.warrantyDurationDays}-day guarantee` : ""}` : undefined}
              >
                <select id="nb-service" className={selectClass} value={serviceId} onChange={(e) => form.setValue("serviceId", e.target.value)}>
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.serviceType} · ₹{o.price}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title="Where and when">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="nb-area" label="City" error={form.error("serviceAreaId")}>
              <select className={selectClass} {...form.bind("nb-area", "serviceAreaId")}>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.district}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="nb-town" label="Town, village or locality" error={form.error("town")}>
              <Input className="h-11" maxLength={80} {...form.bind("nb-town", "town")} />
            </Field>
            <Field id="nb-pin" label="Pincode" error={form.error("pincode")}>
              <Input inputMode="numeric" maxLength={6} className="h-11" {...form.bind("nb-pin", "pincode")} />
            </Field>
            <Field id="nb-street" label="Street or landmark" error={form.error("streetAddress")}>
              <Input className="h-11" maxLength={200} {...form.bind("nb-street", "streetAddress")} />
            </Field>
            <Field id="nb-date" label="Date" error={form.error("date")}>
              <Input
                type="date"
                className="h-11"
                min={today}
                max={addDaysToDateString(today, MAX_BOOKING_DAYS_AHEAD)}
                {...form.bind("nb-date", "date", { onChange: keepTimeValid })}
              />
            </Field>
            <Field id="nb-time" label="Time" error={form.error("time")}>
              <select
                id="nb-time"
                className={selectClass}
                value={form.watch("time") ?? ""}
                onChange={(e) => form.setValue("time", e.target.value as (typeof TIME_SLOTS)[number], { shouldValidate: true })}
              >
                {slots.length === 0 && <option value="">No slots left today. Choose another day.</option>}
                {slots.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Panel>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom,0px))] z-30 border-t bg-white p-2 shadow-lg md:bottom-0 md:left-60">
        <div className="mx-auto flex max-w-2xl gap-2">
          <Button type="button" variant="outline" className="h-11 flex-1" onClick={() => router.push("/admin/bookings")} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" className="h-11 flex-[2]" disabled={saving || !serviceId || areas.length === 0}>
            {saving ? "Creating..." : "Create booking"}
          </Button>
        </div>
      </div>
    </form>
  );
}
