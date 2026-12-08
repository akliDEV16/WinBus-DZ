import { Logo } from "@/components/layout/logo";

/** Cadre commun des pages de connexion / inscription */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden">
      <div className="bg-mesh absolute inset-0 -z-10" aria-hidden />
      <div className="grid-overlay absolute inset-0 -z-10" aria-hidden />
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-10">
        <div className="animated-border p-6 shadow-xl sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo className="mb-4" />
            <h1 className="text-2xl font-bold">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
