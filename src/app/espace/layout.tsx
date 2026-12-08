import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { SpaceSidebar } from "@/components/space/space-sidebar";

export const dynamic = "force-dynamic";

export default async function SpaceLayout({ children }: LayoutProps<"/espace">) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  if (user.status === "pending") redirect("/attente");
  return (
    <div className="mx-auto flex max-w-7xl gap-6 px-3 py-6 sm:px-6">
      <SpaceSidebar name={user.name} role={user.role} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
