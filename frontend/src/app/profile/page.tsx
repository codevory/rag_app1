import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Mail, UserRound } from "lucide-react";
import { getCurrentUser } from "../../lib/auth";
import { logoutAction } from "../login/actions";

export const instant = false;

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unavailable"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
}

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?from=/profile");
  }

  const details = [
    { label: "Username", value: user.username, Icon: UserRound },
    { label: "Email address", value: user.email, Icon: Mail },
    {
      label: "Member since",
      value: formatDate(user.createdAt),
      Icon: CalendarDays,
    },
    {
      label: "Last profile update",
      value: formatDate(user.updatedAt),
      Icon: CalendarDays,
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-amber-brand">
            Account
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Your profile
          </h1>
          <p className="mt-2 text-sm text-muted">
            Account details associated with your SafeRoute 44 sign-in.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-elevated"
        >
          Back to dashboard
        </Link>
      </div>

      <section
        aria-label="Profile information"
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
      >
        <div className="border-b border-border bg-elevated/50 px-6 py-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-brand/15 text-amber-brand">
            <UserRound className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-foreground">
            {user.username}
          </h2>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
        </div>

        <dl className="divide-y divide-border">
          {details.map(({ label, value, Icon }) => (
            <div
              key={label}
              className="flex items-center gap-4 px-6 py-5"
            >
              <Icon
                className="h-5 w-5 shrink-0 text-amber-brand"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  {label}
                </dt>
                <dd className="mt-1 break-all text-sm font-medium text-foreground">
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <form action={logoutAction} className="mt-6">
        <button
          type="submit"
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-elevated"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
