import { SeatMapBoard } from "@/components/seat-map/SeatMapBoard";

/** Secondary view — full seat map + event log. */
export default function DetailsPage() {
  return (
    <main className="pb-8 pt-4 animate-fade-up">
      <div className="mb-5">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">
          Details
        </p>
        <h1 className="mt-1 text-[28px] font-extrabold tracking-tight text-white sm:text-[32px]">
          Seat map & event log
        </h1>
        <p className="mt-1 max-w-xl text-[14px] text-white/85">
          Secondary view for department seats, idle pool, and the full Live
          Event Log.
        </p>
      </div>
      <SeatMapBoard />
    </main>
  );
}
