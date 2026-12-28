import MemberPage from "./MemberPage";
import PackageSection from "./PackageSection";

export default function PartnerPackagesPage({ data }) {
  const { partner, packages = [], packageOrders = [], depositAccount } = data;
  return (
    <MemberPage partner={partner}>
      <PackageSection packages={packages} orders={packageOrders} depositAccount={depositAccount} />
    </MemberPage>
  );
}
