import { ratingColor } from "@/lib/ratingColor";
import React from "react";
import { Button } from "@/components/ui/button";
import { CategoryImage } from "@/components/custom/categoryIcons";
import { STATUS_LABELS, type BookingStatusValue } from "@/constants/booking";
import { isRepair } from "@/constants/problems";
import type { TrackedBooking } from "@/lib/domain/bookings";
import { rupees } from "@/lib/money";
import { serviceLabel, slotLabel } from "@/lib/words";

const STATUS_STYLE: Record<BookingStatusValue, string> = {
  NEW: "bg-blue-100 text-blue-800",
  CONFIRMED: "bg-green-100 text-green-800",
  ARRIVING: "bg-amber-100 text-amber-800",
  WORKING: "bg-amber-100 text-amber-800",
  DELAYED: "bg-orange-100 text-orange-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-200 text-gray-700",
};

const longDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export const visitDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

const arrival = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const day = (iso: string) => longDate(new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));

export interface CardActions {
  onMove: (b: TrackedBooking) => void;
  onCancel: (b: TrackedBooking) => void;
  onClaim: (b: TrackedBooking) => void;
  onReview: (b: TrackedBooking) => void;
}

function Guarantee({ warranty }: { warranty: NonNullable<TrackedBooking["warranty"]> }) {
  const { claim, daysLeft, expiresAt } = warranty;
  if (claim?.status === "PENDING")
    return (
      <div>
        <p className="font-semibold text-blue-700">Claim sent</p>
        <p className="text-[13px] text-slate-500">We are checking it and will message you</p>
      </div>
    );
  if (claim?.status === "APPROVED")
    return (
      <div>
        <p className="font-semibold text-emerald-700">Claim approved</p>
        <p className="text-[13px] text-slate-500">Your free re-service is in this list</p>
      </div>
    );
  if (daysLeft <= 0) return <p className="text-slate-500">Guarantee ended on {day(expiresAt)}</p>;
  return (
    <div>
      <p className="font-semibold text-emerald-700">
        Guarantee: {daysLeft} {daysLeft === 1 ? "day" : "days"} left
      </p>
      <p className="text-[13px] text-slate-500">Until {day(expiresAt)}</p>
      {claim?.status === "REJECTED" && <p className="text-[13px] text-slate-500">Last claim declined: {claim.rejectReason}</p>}
    </div>
  );
}

// One booking on /track. A finished one shows what was paid and its guarantee, any other shows the visit.
export default function TrackedBookingCard({ booking: b, onMove, onCancel, onClaim, onReview }: { booking: TrackedBooking } & CardActions) {
  const done = b.status === "COMPLETED";
  const amount = b.bill ? b.bill.paid : b.price;
  const free = b.isWarrantyRedo && amount === 0;
  const amountLabel = b.bill ? "You paid" : isRepair(b.serviceType) ? "Visit fee" : "Price";
  const people = [b.technicianFirstName && `Technician ${b.technicianFirstName}`, b.district].filter(Boolean).join(", ");
  const rate = b.canReview && (
    <button type="button" onClick={() => onReview(b)} className="tap shrink-0 text-sm font-semibold text-blue-700 hover:underline">
      Rate technician
    </button>
  );
  // The rating link shares the guarantee row unless the claim button is there.
  const rateInRow = !!b.warranty && !b.warranty.canClaim;

  return (
    <li className="rounded-xl border bg-white p-3.5 sm:p-4">
      <div className="flex gap-3">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-50 p-1">
          <CategoryImage category={b.applianceCategory} />
        </div>
        <div className="min-w-0 flex-1 text-sm text-slate-600">
          {!done && (
            <span className={`mb-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[b.status]}`}>{STATUS_LABELS[b.status]}</span>
          )}
          <h3 className="text-base font-bold leading-snug text-slate-900">{serviceLabel(b.serviceType, b.applianceCategory, b.applianceSubType)}</h3>
          <p>{done ? longDate(b.date) : `${visitDate(b.date)}, ${slotLabel(b.time)}`}</p>
          {!done && b.confirmedArrivalAt && <p className="font-medium text-slate-900">Arriving {arrival(b.confirmedArrivalAt)}</p>}
          <p>{people}</p>
          {b.bill?.declined && <p>Repair not done, only the visit fee</p>}
          {b.bill && !b.bill.declined && b.bill.parts > 0 && (
            <p>
              Service {rupees(b.bill.service)} + parts {rupees(b.bill.parts)}
            </p>
          )}
          {b.isWarrantyRedo && <p className="font-medium text-emerald-700">Free re-service under your guarantee</p>}
          {b.review && (
            <p>
              Your review:{" "}
              <span role="img" aria-label={`${b.review.rating} out of 5 stars`} className={ratingColor(b.review.rating)}>
                {"★".repeat(b.review.rating)}
                {"☆".repeat(5 - b.review.rating)}
              </span>
              {b.review.comment ? ` "${b.review.comment}"` : ""}
            </p>
          )}
          {!rateInRow && rate && <div className="mt-1">{rate}</div>}
        </div>
        {b.status !== "CANCELLED" && (
          <div className="shrink-0 text-right">
            <p className="text-base font-bold text-slate-900">{free ? "Free" : rupees(amount)}</p>
            {!free && <p className="text-xs text-slate-500">{amountLabel}</p>}
          </div>
        )}
      </div>

      {b.warranty && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t pt-3 text-sm">
          <Guarantee warranty={b.warranty} />
          {b.warranty.canClaim ? (
            <Button className="tap h-10 shrink-0 px-3.5 text-sm font-semibold" onClick={() => onClaim(b)}>
              Claim guarantee
            </Button>
          ) : (
            rate
          )}
        </div>
      )}

      {(b.canReschedule || b.canCancel) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {b.canReschedule && (
            <Button variant="outline" className="tap h-10 px-3.5" onClick={() => onMove(b)}>
              Change time
            </Button>
          )}
          {b.canCancel && (
            <Button variant="outline" className="tap h-10 px-3.5 text-red-600" onClick={() => onCancel(b)}>
              Cancel
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
