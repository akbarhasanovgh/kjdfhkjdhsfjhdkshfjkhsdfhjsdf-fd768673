import { SidebarLayout } from "@/components/SidebarLayout";
import { PortfolioEditor } from "@/components/portfolio/PortfolioEditor";
import { useSEO } from "@/hooks/useSEO";

export default function PortfolioBuilderPage() {
  useSEO({
    title: "Portfolio Builder - EduPath",
    description: "Universitetlarga ko'rsatish uchun chiroyli onlayn portfolio yarating va ulashing.",
  });

  return (
    <SidebarLayout>
      <PortfolioEditor />
    </SidebarLayout>
  );
}
