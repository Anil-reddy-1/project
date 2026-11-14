import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { DashboardLayout } from "../components/layout";
import { Button } from "../components/ui/button";
import { usePageMeta } from "../hooks/usePageMeta";

export function Unauthorized() {
  usePageMeta({
    title: "Access denied",
    description: "You do not have permission to view this page.",
    noindex: true,
  });

  return (
    <DashboardLayout title="Access denied">
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <div className="mb-5 grid h-16 w-16 place-items-center rounded-card bg-[#F6E1DC]">
          <ShieldAlert className="h-8 w-8 text-bad" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-ink">Access denied</h1>
        <p className="mt-2 text-sm text-ink-2">
          You do not have the required permissions to access this page. Contact your administrator if you believe this
          is an error.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Go to home</Link>
        </Button>
      </div>
    </DashboardLayout>
  );
}
