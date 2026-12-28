import PackageOrdersCard from "./PackageOrdersCard";

// 패키지 메뉴: 구매 신청 처리. 패키지 목록은 설정 메뉴에서 관리합니다.
export default function PackagesTab({ data }) {
  const { orders = [] } = data || {};
  return (
    <div className="space-y-6">
      <PackageOrdersCard orders={orders} />
    </div>
  );
}
