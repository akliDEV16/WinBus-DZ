import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

export function Section({ id, kicker, title, lead, children, className }: { id?: string; kicker: string; title: string; lead?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("relative mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20", className)}>
      <Reveal className="mx-auto mb-10 max-w-3xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">{kicker}</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{title}</h2>
        {lead && <p className="mt-3 text-muted sm:text-lg">{lead}</p>}
      </Reveal>
      {children}
    </section>
  );
}
