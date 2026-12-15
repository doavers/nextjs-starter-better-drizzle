import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  LayoutDashboard,
  Mail,
  Settings,
  ShieldCheck,
  ShieldOff,
  XCircle,
} from "lucide-react";
import { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Reveal, SpotlightCard, StaggerCard, StaggerGrid } from "@/components/main/motion/motion-primitives";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AUTH_CONFIG } from "@/config/auth-config";
import { MFA_ENABLED } from "@/config/mfa-config";
import { auth } from "@/lib/auth";
import { formatDate } from "@/lib/datetime";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("title") };
}

async function ProfilePage() {
  const t = await getTranslations("profile");

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session || !session.user) {
    redirect(AUTH_CONFIG.loginPage);
  }

  const user = session.user;
  const joined = formatDate(user.createdAt, { month: "long", year: "numeric" });
  // The users table carries the column even when the plugin is off, so the value
  // arrives regardless; only the switch decides whether the tile is meaningful.
  const twoFactorEnabled = (user as { twoFactorEnabled?: boolean }).twoFactorEnabled;
  const showTwoFactor = MFA_ENABLED && typeof twoFactorEnabled === "boolean";

  const quickLinks = [
    {
      href: AUTH_CONFIG.dashboardPage,
      label: t("dashboard"),
      description: t("dashboard-description"),
      icon: LayoutDashboard,
    },
    {
      href: "/dashboard/settings",
      label: t("settings"),
      description: t("settings-description"),
      icon: Settings,
    },
    {
      href: "/docs",
      label: t("docs"),
      description: t("docs-description"),
      icon: BookOpen,
    },
  ];

  return (
    <main className="mx-auto max-w-screen-xl px-4 pt-24 pb-16 md:pt-28 lg:pt-32">
      <Reveal>
        <section className="from-primary/15 via-background to-accent/40 relative overflow-hidden rounded-3xl border bg-gradient-to-br p-8 md:p-12">
          <div
            aria-hidden
            className="bg-primary/20 pointer-events-none absolute -top-24 -right-20 size-72 rounded-full blur-3xl"
          />
          <div
            aria-hidden
            className="bg-chart-3/20 pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full blur-3xl"
          />

          <div className="relative z-10 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <Avatar className="ring-background size-24 ring-4">
                <AvatarImage src={user.image ?? undefined} alt={user.name ?? ""} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-medium">
                  {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-2">
                <p className="text-muted-foreground text-sm">{t("welcome")}</p>
                <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{user.name}</h1>
                <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <Badge variant="secondary" className="capitalize">
                    {user.role ?? "user"}
                  </Badge>
                  <span className="flex items-center gap-1.5">
                    <Mail className="size-4" />
                    {user.email}
                    {user.emailVerified ? (
                      <span className="text-primary flex items-center gap-1">
                        <CheckCircle2 className="size-4" />
                        {t("verified")}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <XCircle className="size-4" />
                        {t("unverified")}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-4" />
                    {t("member-since")} {joined}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto md:flex-col">
              <Button asChild size="lg">
                <Link href={AUTH_CONFIG.dashboardPage}>
                  {t("go-to-dashboard")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/dashboard/settings">
                  <Settings className="size-4" />
                  {t("settings")}
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </Reveal>

      <StaggerGrid className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StaggerCard className="bg-card rounded-xl border p-5">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{t("role")}</p>
          <p className="mt-2 text-lg font-semibold capitalize">{user.role ?? "user"}</p>
        </StaggerCard>
        <StaggerCard className="bg-card rounded-xl border p-5">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{t("member-since")}</p>
          <p className="mt-2 text-lg font-semibold">{joined}</p>
        </StaggerCard>
        <StaggerCard className="bg-card rounded-xl border p-5">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">Email</p>
          <p className="mt-2 flex items-center gap-2 text-lg font-semibold">
            {user.emailVerified ? (
              <>
                <CheckCircle2 className="text-primary size-5" />
                {t("verified")}
              </>
            ) : (
              <>
                <XCircle className="size-5" />
                {t("unverified")}
              </>
            )}
          </p>
        </StaggerCard>
        {showTwoFactor ? (
          <StaggerCard className="bg-card rounded-xl border p-5">
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{t("two-factor")}</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-semibold">
              {twoFactorEnabled ? (
                <>
                  <ShieldCheck className="text-primary size-5" />
                  {t("enabled")}
                </>
              ) : (
                <>
                  <ShieldOff className="size-5" />
                  {t("disabled")}
                </>
              )}
            </p>
          </StaggerCard>
        ) : null}
      </StaggerGrid>

      <div className="mt-10">
        <h2 className="text-lg font-semibold">{t("quick-links")}</h2>
        <StaggerGrid className="mt-4 grid gap-4 sm:grid-cols-3">
          {quickLinks.map((link) => (
            <StaggerCard key={link.href}>
              <SpotlightCard className="h-full">
                <Link href={link.href} className="flex h-full flex-col gap-2">
                  <link.icon className="size-5" />
                  <span className="font-medium">{link.label}</span>
                  <span className="text-muted-foreground text-sm">{link.description}</span>
                </Link>
              </SpotlightCard>
            </StaggerCard>
          ))}
        </StaggerGrid>
      </div>
    </main>
  );
}

export default ProfilePage;
