"use client";
import React, { use } from "react";
import Link from "next/link";
import ServiceForm from "@/components/custom/admin/serviceForm";
import { useApi } from "@/components/custom/data/useApi";
import { EmptyState, ListSkeleton } from "@/components/custom/admin/ui";
import type { ServiceItem } from "@/types/service";

export default function EditServicePage(props: { params: Promise<{ id: string }> }) {
  const params = use(props.params);
  const { data: service, status } = useApi<ServiceItem>(`/api/services/${params.id}`, { fail: "Could not load the service", quiet: [404], fresh: true });

  if (status === 404) {
    return (
      <div>
        <EmptyState title="This service was not found" text="It may have been deleted." />
        <p className="mt-3 text-center">
          <Link href="/admin/services" className="text-blue-700 underline">
            Back to services
          </Link>
        </p>
      </div>
    );
  }
  if (!service) return <ListSkeleton rows={3} />;
  return <ServiceForm service={service} />;
}
