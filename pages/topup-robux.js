import CategoryLandingPage from "../components/CategoryLandingPage";
import RobuxOrderCard from "../components/RobuxOrderCard";

export default function TopupRobuxLandingPage() {
  return (
    <CategoryLandingPage
      landingKey="topup-robux"
      categories={[]}
      products={[]}
      stats={{ totalProducts: 6, availableProducts: 6 }}
      customOrderSection={<RobuxOrderCard />}
    />
  );
}
