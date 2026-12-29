import HomeAction from "@/components/features/HomeAction";
import PublicTools from "@/components/features/PublicTools";
import HomeView from "@/components/views/HomeView";

export default function Home() {
  return <HomeView action={<HomeAction />} tools={<PublicTools />} />;
}
