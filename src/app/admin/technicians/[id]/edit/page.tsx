"use client";
import React, { use } from "react";
import TechnicianForm from "@/components/custom/admin/technicianForm";
import { useApi } from "@/components/custom/data/useApi";
import Loading from "@/components/custom/loading";
import type { TechnicianDetail } from "@/lib/domain/technicians";

export default function EditTechnicianPage(props: { params: Promise<{ id: string }> }) {
  const params = use(props.params);
  const { data: technician } = useApi<TechnicianDetail>(`/api/admin/technicians/${params.id}`, { fail: "Could not load technician", fresh: true });

  if (!technician) {
    return (
      <div className="w-full h-[400px] flex items-center justify-center">
        <Loading label="Please Wait..." />
      </div>
    );
  }

  return <TechnicianForm technician={technician} />;
}
