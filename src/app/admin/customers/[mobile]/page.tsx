"use client";
import React, { use, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Ban, Phone } from "lucide-react";
import { MdWhatsapp } from "react-icons/md";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdmin } from "@/components/custom/admin/AdminContext";
import AdminStatusBadge from "@/components/custom/admin/AdminStatusBadge";
import { useApi, useSave } from "@/components/custom/data/useApi";
import { useZodForm } from "@/components/custom/data/useZodForm";
import { EmptyState, ListSkeleton, PageTitle, Panel, RowCard, StatTile } from "@/components/custom/admin/ui";
import { friendlyDay } from "@/components/custom/technician/techFormat";
import { CATEGORY_LABELS } from "@/constants/appliances";
import { rupees } from "@/lib/money";
import { BlockInputSchema } from "@/schema/customer";
import type { CustomerDetail } from "@/lib/domain/customers";

function BlockForm({ url, onClose }: { url: string; onClose: () => void }) {
  const form = useZodForm(BlockInputSchema, { reason: "" });
  const save = useSave({
    fail: "Could not block",
    onDone: (_, message) => {
      toast.success(message);
      onClose();
    },
  });
  return (
    <form onSubmit={form.handleSubmit((v) => save.send("POST", url, v))} className="grid gap-2" noValidate>
      <label htmlFor="block-reason" className="text-xs font-medium text-slate-700">
        Why? (kept in the activity log)
      </label>
      <Input className="h-11" maxLength={200} placeholder="e.g. Repeated fake bookings" {...form.bind("block-reason", "reason")} />
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={save.saving}>
          Cancel
        </Button>
        <Button type="submit" className="bg-red-600 hover:bg-red-700" disabled={save.saving || form.watch("reason").trim().length < 3}>
          {save.saving ? "Blocking..." : "Block this number"}
        </Button>
      </div>
    </form>
  );
}

export default function CustomerPage(props: { params: Promise<{ mobile: string }> }) {
  const params = use(props.params);
  const { me } = useAdmin();
  const isOwner = me?.isOwner ?? false;
  const [blocking, setBlocking] = useState(false);
  const { data: customer, status } = useApi<CustomerDetail>(`/api/admin/customers/${params.mobile}`, { fail: "Could not load the customer", quiet: [404] });

  const blockUrl = `/api/admin/customers/${params.mobile}/block`;
  const release = useSave({ fail: "Could not unblock", onDone: (_, message) => toast.success(message) });
  const unblock = () => {
    if (window.confirm("Let this number book again?")) release.send("DELETE", blockUrl);
  };

  if (status === 404) return <EmptyState title="Customer not found" text="There are no bookings from this number in your stores." />;
  if (!customer) return <ListSkeleton rows={3} />;
  const t = customer.totals;

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle
        title={customer.names[0]}
        sub={
          <>
            <Link href="/admin/customers" className="text-blue-700 underline">
              Customers
            </Link>{" "}
            · {customer.mobile}
            {customer.names.length > 1 && ` · also booked as ${customer.names.slice(1).join(", ")}`}
          </>
        }
      />

      <div className="mb-3 flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <a href={`tel:+91${customer.mobile}`}>
            <Phone className="mr-1.5 h-4 w-4" aria-hidden="true" /> Call
          </a>
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={`https://wa.me/91${customer.mobile}`} target="_blank" rel="noopener noreferrer">
            <MdWhatsapp className="mr-1.5 h-4 w-4" aria-hidden="true" /> WhatsApp
          </a>
        </Button>
        <Button asChild size="sm">
          <Link href="/admin/bookings/new">New booking</Link>
        </Button>
      </div>

      {customer.isBlocked && (
        <div role="status" className="mb-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          <p className="flex items-center gap-1.5 font-semibold">
            <Ban className="h-4 w-4" aria-hidden="true" /> This number is blocked and cannot book
          </p>
          {customer.blockedReason && <p className="mt-1">{customer.blockedReason}</p>}
          {isOwner && (
            <Button size="sm" variant="outline" className="mt-2" onClick={unblock} disabled={release.saving}>
              Unblock
            </Button>
          )}
        </div>
      )}

      <div className="mb-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatTile label="Bookings" value={t.bookings} note={`${t.completed} done · ${t.cancelled} cancelled`} tone="strong" />
        <StatTile label="Paid" value={rupees(t.spent)} note="Cash collected" tone="strong" />
        <StatTile
          label="Rating given"
          value={customer.averageRating ?? "-"}
          note={customer.averageRating ? "Average of their reviews" : "No reviews yet"}
          tone="strong"
        />
        <StatTile
          label="Guarantee claims"
          value={t.claims}
          note={`Customer since ${new Date(customer.firstBookingAt).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}`}
        />
      </div>

      <Panel title="Bookings" className="mb-3">
        <ul className="grid gap-2">
          {customer.bookings.map((b) => (
            <li key={b.id}>
              <RowCard href={`/admin/bookings/${b.id}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-blue-700">
                      {friendlyDay(b.date)}, {b.time}
                    </p>
                    <p className="truncate text-sm font-medium text-slate-900">
                      {b.serviceType} <span className="font-normal text-slate-500">· {CATEGORY_LABELS[b.applianceCategory]}</span>
                    </p>
                  </div>
                  <AdminStatusBadge status={b.status} />
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {b.bookingRef} · {b.town}, {b.district} · {b.technicianName ?? "No technician"} ·{" "}
                  {b.isWarrantyRedo ? "Free re-service" : rupees(b.amountCollected ?? b.price)}
                  {b.rating ? ` · ${b.rating}★` : ""}
                </p>
              </RowCard>
            </li>
          ))}
        </ul>
      </Panel>

      {isOwner && !customer.isBlocked && (
        <Panel title="Block this number">
          {blocking ? (
            <BlockForm url={blockUrl} onClose={() => setBlocking(false)} />
          ) : (
            <>
              <p className="text-sm text-slate-600">
                A blocked number cannot book on the website or through an assistant. Use this for repeated fake bookings or abuse.
              </p>
              <Button variant="outline" size="sm" className="mt-2 text-red-700" onClick={() => setBlocking(true)}>
                <Ban className="mr-1.5 h-4 w-4" aria-hidden="true" /> Block
              </Button>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}
