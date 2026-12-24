"use client";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { MdCancel, MdCheckCircle, MdLocalShipping, MdBuild, MdWarningAmber, MdMarkEmailRead } from "react-icons/md";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CATEGORY_LABELS } from "@/constants/appliances";
import { MAX_BOOKING_DAYS_AHEAD, MIN_LEAD_MINUTES, STATUS_LABELS, TIME_SLOTS, type BookingStatusValue } from "@/constants/booking";
import { isRepair } from "@/constants/problems";
import { addDaysToDateString, istDateString, istMinutesOfDay, slotToMinutes } from "@/lib/time";
import Footer from "@/components/custom/footer";
import { BUSINESS } from "@/constants/business";
import { normalizeIndianMobile, isValidIndianMobile } from "@/lib/phone";
import type { TrackedBooking } from "@/lib/domain/bookings";
import { rupees } from "@/lib/money";
import { serviceLabel, slotLabel } from "@/lib/words";

const STATUS_STYLE: Record<BookingStatusValue, { icon: React.ElementType; className: string }> = {
  NEW: { icon: MdMarkEmailRead, className: "bg-blue-100 text-blue-800" },
  CONFIRMED: { icon: MdCheckCircle, className: "bg-green-100 text-green-800" },
  ARRIVING: { icon: MdLocalShipping, className: "bg-amber-100 text-amber-800" },
  WORKING: { icon: MdBuild, className: "bg-amber-100 text-amber-800" },
  DELAYED: { icon: MdWarningAmber, className: "bg-orange-100 text-orange-800" },
  COMPLETED: { icon: MdCheckCircle, className: "bg-green-100 text-green-800" },
  CANCELLED: { icon: MdCancel, className: "bg-gray-200 text-gray-700" },
};

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

// The reference is asked for, never shown: a phone number alone must not be enough to change someone's booking.
function ReferenceField({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Booking reference
      </label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="PCC-AB12CD"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={20}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        You got it when you booked. Lost it? Call us on{" "}
        <a className="underline" href={`tel:+91${BUSINESS.phone}`}>
          {BUSINESS.phone}
        </a>
        .
      </p>
    </div>
  );
}

const hasReference = (v: string) => v.replace(/[^a-z0-9]/gi, "").length >= 6;

export default function TrackPage() {
  const [mobile, setMobile] = useState("");
  const [bookings, setBookings] = useState<TrackedBooking[] | null>(null);
  const [searchedMobile, setSearchedMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toCancel, setToCancel] = useState<TrackedBooking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [reference, setReference] = useState("");
  const [toClaim, setToClaim] = useState<TrackedBooking | null>(null);
  const [issue, setIssue] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState("");
  const [toReview, setToReview] = useState<TrackedBooking | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const [toMove, setToMove] = useState<TrackedBooking | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState("");
  const today = istDateString();
  const slots = newDate === today ? TIME_SLOTS.filter((t) => slotToMinutes(t) >= istMinutesOfDay() + MIN_LEAD_MINUTES) : [...TIME_SLOTS];

  const lookup = async (number: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/bookings/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: number }),
      });
      const json = await res.json();
      if (json.status === "success") {
        setBookings(json.data);
        setSearchedMobile(number);
      } else {
        setBookings(null);
        setError(json.message || "Could not find your bookings");
      }
    } catch {
      setBookings(null);
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeIndianMobile(mobile);
    if (!isValidIndianMobile(normalized)) {
      setError("Enter the 10 digit mobile number you booked with");
      setBookings(null);
      return;
    }
    lookup(normalized);
  };

  const cancel = async () => {
    if (!toCancel) return;
    setCancelling(true);
    setCancelError("");
    try {
      const res = await fetch("/api/bookings/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef: reference, bookingId: toCancel.id, mobile: searchedMobile }),
      });
      const json = await res.json();
      if (json.status === "success") {
        toast.success("Booking cancelled");
        setToCancel(null);
        await lookup(searchedMobile);
      } else {
        setCancelError(json.message || "Could not cancel");
      }
    } catch {
      setCancelError("Could not cancel. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  const move = async () => {
    if (!toMove) return;
    setMoving(true);
    setMoveError("");
    try {
      const res = await fetch("/api/bookings/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef: reference, bookingId: toMove.id, mobile: searchedMobile, date: newDate, time: newTime }),
      });
      const json = await res.json();
      if (json.status === "success") {
        toast.success("Visit time changed. We will confirm it soon.");
        setToMove(null);
        await lookup(searchedMobile);
      } else {
        setMoveError(json.message || "Could not change the time");
      }
    } catch {
      setMoveError("Could not change the time. Please try again.");
    } finally {
      setMoving(false);
    }
  };

  const review = async () => {
    if (!toReview) return;
    setReviewing(true);
    setReviewError("");
    try {
      const res = await fetch("/api/bookings/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef: reference, bookingId: toReview.id, mobile: searchedMobile, rating: stars, comment: comment || undefined }),
      });
      const json = await res.json();
      if (json.status === "success") {
        toast.success(json.message);
        setToReview(null);
        setStars(0);
        setComment("");
        await lookup(searchedMobile);
      } else {
        setReviewError(json.message || "Could not save your review");
      }
    } catch {
      setReviewError("Could not save your review. Please try again.");
    } finally {
      setReviewing(false);
    }
  };

  const claim = async () => {
    if (!toClaim) return;
    setClaiming(true);
    setClaimError("");
    try {
      const res = await fetch("/api/bookings/warranty-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef: reference, bookingId: toClaim.id, mobile: searchedMobile, issue }),
      });
      const json = await res.json();
      if (json.status === "success") {
        toast.success(json.message);
        setToClaim(null);
        setIssue("");
        await lookup(searchedMobile);
      } else {
        setClaimError(json.message || "Could not send your claim");
      }
    } catch {
      setClaimError("Could not send your claim. Please try again.");
    } finally {
      setClaiming(false);
    }
  };

  return (
    <>
      <main className="page-read py-6 lg:py-10 min-h-[70vh]">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Track your booking</h1>
        <p className="text-sm text-muted-foreground mb-5">Enter the mobile number you used while booking.</p>

        <form onSubmit={onSubmit} noValidate className="flex gap-2 mb-6">
          <div className="flex-1">
            <label htmlFor="track-mobile" className="sr-only">
              Mobile number
            </label>
            <Input
              id="track-mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10 digit mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "track-error" : undefined}
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Checking..." : "Track"}
          </Button>
        </form>

        {error && (
          <p id="track-error" role="alert" className="text-sm text-red-600 mb-4">
            {error}
          </p>
        )}

        {bookings !== null && bookings.length === 0 && (
          <p className="text-muted-foreground">
            No bookings found for this number. If you just booked, please check the number or call us on{" "}
            <a className="underline" href={`tel:+91${BUSINESS.phone}`}>
              {BUSINESS.phone}
            </a>
            .
          </p>
        )}

        <div className="flex flex-col gap-4">
          {bookings?.map((b) => {
            const style = STATUS_STYLE[b.status];
            const Icon = style.icon;
            return (
              <Card key={b.id}>
                <CardContent className="grid grid-cols-1 gap-2 p-4">
                  <div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${style.className}`}>
                      <Icon aria-hidden="true" className="h-4 w-4" />
                      {STATUS_LABELS[b.status]}
                    </span>
                  </div>
                  <div className="font-semibold">{serviceLabel(b.serviceType, b.applianceCategory, b.applianceSubType)}</div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-muted-foreground">Requested for</dt>
                    <dd>
                      {formatDate(b.date)}, {slotLabel(b.time)}
                    </dd>
                    {b.confirmedArrivalAt && (
                      <>
                        <dt className="text-muted-foreground">Arriving</dt>
                        <dd>{formatDateTime(b.confirmedArrivalAt)}</dd>
                      </>
                    )}
                    {b.technicianFirstName && (
                      <>
                        <dt className="text-muted-foreground">Technician</dt>
                        <dd>{b.technicianFirstName}</dd>
                      </>
                    )}
                    <dt className="text-muted-foreground">Area</dt>
                    <dd>{b.district}</dd>
                    {b.bill ? (
                      <>
                        <dt className="text-muted-foreground">{b.bill.declined ? "Visit fee" : "Service charge"}</dt>
                        <dd>{rupees(b.bill.service)}</dd>
                        {!b.bill.declined && (
                          <>
                            <dt className="text-muted-foreground">Parts</dt>
                            <dd>{rupees(b.bill.parts)}</dd>
                          </>
                        )}
                        <dt className="font-semibold">You paid</dt>
                        <dd className="font-semibold">{rupees(b.bill.paid)}</dd>
                      </>
                    ) : (
                      <>
                        <dt className="text-muted-foreground">{isRepair(b.serviceType) && !b.isWarrantyRedo ? "Visit fee" : "Price"}</dt>
                        <dd>{rupees(b.price)}</dd>
                      </>
                    )}
                  </dl>
                  {b.review && (
                    <p className="text-sm text-muted-foreground">
                      Your review:{" "}
                      <span aria-label={`${b.review.rating} out of 5 stars`}>
                        {"★".repeat(b.review.rating)}
                        {"☆".repeat(5 - b.review.rating)}
                      </span>
                      {b.review.comment ? ` "${b.review.comment}"` : ""}
                    </p>
                  )}
                  {b.canReview && (
                    <div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReviewError("");
                          setStars(0);
                          setReference("");
                          setToReview(b);
                        }}
                      >
                        Rate your technician
                      </Button>
                    </div>
                  )}
                  {b.isWarrantyRedo && <p className="text-sm font-medium text-green-700">Free re-service under your guarantee</p>}
                  {b.warranty && (
                    <div className="rounded-md bg-muted p-3 text-sm">
                      {b.warranty.claim?.status === "PENDING" ? (
                        <p>Your guarantee claim is with us. We will confirm by message shortly.</p>
                      ) : b.warranty.claim?.status === "APPROVED" ? (
                        <p>Your guarantee claim was approved. Your free re-service appears in this list.</p>
                      ) : b.warranty.daysLeft > 0 ? (
                        <p>
                          Guaranteed until {formatDate(b.warranty.expiresAt.slice(0, 10))} ({b.warranty.daysLeft} {b.warranty.daysLeft === 1 ? "day" : "days"}{" "}
                          left).
                          {b.warranty.claim?.status === "REJECTED" && <> Your last claim was declined: {b.warranty.claim.rejectReason}.</>}
                        </p>
                      ) : (
                        <p>The guarantee on this service ended on {formatDate(b.warranty.expiresAt.slice(0, 10))}.</p>
                      )}
                      {b.warranty.canClaim && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 h-auto min-h-9 whitespace-normal py-1.5"
                          onClick={() => {
                            setClaimError("");
                            setReference("");
                            setToClaim(b);
                          }}
                        >
                          Problem again? Claim a free re-service
                        </Button>
                      )}
                    </div>
                  )}
                  {(b.canReschedule || b.canCancel) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {b.canReschedule && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setMoveError("");
                            setReference("");
                            setNewDate(b.date > today ? b.date : addDaysToDateString(today, 1));
                            setNewTime(b.time);
                            setToMove(b);
                          }}
                        >
                          Change date or time
                        </Button>
                      )}
                      {b.canCancel && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600"
                          onClick={() => {
                            setCancelError("");
                            setReference("");
                            setToCancel(b);
                          }}
                        >
                          Cancel booking
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <AlertDialog open={toReview !== null}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>How was the service?</AlertDialogTitle>
              <AlertDialogDescription>
                {toReview?.serviceType} by {toReview?.technicianFirstName ?? "our technician"}. Your name and review will be shown on our website.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="grid gap-3">
              <ReferenceField id="review-reference" value={reference} onChange={setReference} />
              <div role="radiogroup" aria-label="Rating" className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={stars === n}
                    aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                    onClick={() => setStars(n)}
                    className={`h-11 w-11 rounded-md border text-2xl leading-none ${n <= stars ? "text-amber-500" : "text-gray-300"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="review-comment" className="text-sm font-medium">
                  Comment (optional)
                </label>
                <textarea
                  id="review-comment"
                  className="rounded-md border bg-background px-3 py-2 text-sm"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={500}
                  rows={3}
                />
              </div>
              {reviewError && (
                <p role="alert" className="text-sm text-red-600">
                  {reviewError}
                </p>
              )}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setToReview(null)} disabled={reviewing}>
                Close
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  review();
                }}
                disabled={reviewing || stars === 0 || !hasReference(reference)}
              >
                {reviewing ? "Sending..." : "Submit review"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={toClaim !== null}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Claim a free re-service</AlertDialogTitle>
              <AlertDialogDescription>{toClaim?.serviceType}. Tell us what is wrong and we will review it.</AlertDialogDescription>
            </AlertDialogHeader>
            <ReferenceField id="claim-reference" value={reference} onChange={setReference} />
            <div className="grid gap-1.5">
              <label htmlFor="claim-issue" className="text-sm font-medium">
                What is the problem?
              </label>
              <textarea
                id="claim-issue"
                className="rounded-md border bg-background px-3 py-2 text-sm"
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                maxLength={500}
                rows={4}
                aria-describedby={claimError ? "claim-error" : undefined}
              />
              {claimError && (
                <p id="claim-error" role="alert" className="text-sm text-red-600">
                  {claimError}
                </p>
              )}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setToClaim(null)} disabled={claiming}>
                Close
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  claim();
                }}
                disabled={claiming || issue.trim().length < 10 || !hasReference(reference)}
              >
                {claiming ? "Sending..." : "Send claim"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={toMove !== null}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Change your visit</AlertDialogTitle>
              <AlertDialogDescription>
                {toMove?.serviceType}, now on {toMove && formatDate(toMove.date)}, {toMove && slotLabel(toMove.time)}. We will confirm a technician for the new
                time.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid content-start gap-1.5">
                <label htmlFor="move-date" className="text-sm font-medium">
                  New date
                </label>
                <Input
                  id="move-date"
                  type="date"
                  min={today}
                  max={addDaysToDateString(today, MAX_BOOKING_DAYS_AHEAD)}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
              </div>
              <div className="grid content-start gap-1.5">
                <label htmlFor="move-time" className="text-sm font-medium">
                  New time
                </label>
                <select
                  id="move-time"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={slots.some((t) => t === newTime) ? newTime : ""}
                  onChange={(e) => setNewTime(e.target.value)}
                >
                  <option value="">{slots.length ? "Choose a time" : "No slots left today"}</option>
                  {slots.map((t) => (
                    <option key={t} value={t}>
                      {slotLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <ReferenceField id="move-reference" value={reference} onChange={setReference} />
            {moveError && (
              <p role="alert" className="text-sm text-red-600">
                {moveError}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setToMove(null)} disabled={moving}>
                Keep this time
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  move();
                }}
                disabled={moving || !newDate || !slots.some((t) => t === newTime) || !hasReference(reference)}
              >
                {moving ? "Saving..." : "Change visit"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={toCancel !== null}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
              <AlertDialogDescription>
                {toCancel?.serviceType} on {toCancel && formatDate(toCancel.date)}, {toCancel && slotLabel(toCancel.time)}. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <ReferenceField id="cancel-reference" value={reference} onChange={setReference} />
            {cancelError && (
              <p role="alert" className="text-sm text-red-600">
                {cancelError}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setToCancel(null)} disabled={cancelling}>
                Keep booking
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  cancel();
                }}
                disabled={cancelling || !hasReference(reference)}
              >
                {cancelling ? "Cancelling..." : "Yes, cancel"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
      <Footer />
    </>
  );
}
