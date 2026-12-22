import { useState } from "react";
import PartnerSidebar from "./PartnerSidebar";
import PackageSection from "./PackageSection";
import PartnerProfileDialog from "./PartnerProfileDialog";

export default function PartnerPackagesPage({ data }) {
  const { partner, packages = [], packageOrders = [] } = data;
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <PartnerSidebar partner={partner} onEdit={() => setEditOpen(true)} />

      <div className="min-w-0 flex-1">
        <PackageSection packages={packages} orders={packageOrders} />
      </div>

      <PartnerProfileDialog open={editOpen} onOpenChange={setEditOpen} partner={partner} />
    </div>
  );
}