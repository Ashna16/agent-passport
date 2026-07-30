import { PagePlaceholder } from "@/components/ui/PagePlaceholder";
import Link from "next/link";

export default function BillingPage() {
  return (
    <main className="pb-8 pt-4 animate-fade-up">
      <PagePlaceholder
        title="Billing"
        body="Stripe subscription detail and proration history. Agent plan edits require Auth0 login."
      />
      <div className="mt-4">
        <Link
          href="/billing/edit"
          className="inline-flex h-11 items-center rounded-full bg-white px-5 text-[13px] font-semibold text-[#4A22C9] shadow-sm transition hover:bg-[#F0EEF5]"
        >
          Agent: edit Stripe plan
        </Link>
      </div>
    </main>
  );
}
