import { SubscriptionBanner } from "@/components/SubscriptionBanner";

export default function CoachLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SubscriptionBanner />
      {children}
    </>
  );
}
