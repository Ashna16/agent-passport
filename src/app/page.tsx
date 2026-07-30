import { DemoSplitScreen } from "@/components/demo/DemoSplitScreen";

export default function HomePage() {
  return (
    <main className="pb-8 pt-4 animate-fade-up">
      <div className="mb-5">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">
          Live demo
        </p>
        <h1 className="mt-1 text-[28px] font-extrabold tracking-tight text-white sm:text-[32px]">
          Headcount → seats
        </h1>
        <p className="mt-1 max-w-xl text-[14px] text-white/85">
          Real WorkOS Directory Sync drives Auth0 scope checks and live Stripe
          subscription updates.
        </p>
      </div>
      <DemoSplitScreen />
    </main>
  );
}
