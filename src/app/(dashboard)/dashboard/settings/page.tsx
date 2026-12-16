import { eq } from "drizzle-orm";
import { Settings, User, Shield, Bell, Building, Globe } from "lucide-react";
import { Metadata } from "next";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";

import { getUserLocale } from "@/actions/locale";
import { Heading } from "@/components/common/heading";
import PageContainer from "@/components/dashboard/layout/page-container";
import { ActiveSessionsCard } from "@/components/dashboard/settings/active-sessions-card";
import { ChangePasswordForm } from "@/components/dashboard/settings/change-password-form";
import { HashTabs } from "@/components/dashboard/settings/hash-tabs";
import { PreferencesForm } from "@/components/dashboard/settings/preferences-form";
import { ProfileForm } from "@/components/dashboard/settings/profile-form";
import { SecurityAlertsToggle } from "@/components/dashboard/settings/security-alerts-toggle";
import { TwoFactorSettings } from "@/components/dashboard/settings/two-factor-settings";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LDAP_DOMAIN, LDAP_ENABLED } from "@/config/ldap-config";
import { MFA_ENABLED } from "@/config/mfa-config";
import { db } from "@/db/drizzle";
import { members, users } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Dashboard: Settings",
  description: "Manage your account settings, preferences, and organization configuration",
};

const SETTINGS_TABS = ["profile", "security", "notifications", "organization", "preferences"];

export default async function SettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const t = await getTranslations("settings");
  const currentUser = session?.user.id
    ? await db.query.users.findFirst({ where: eq(users.id, session.user.id) })
    : null;

  const locale = (await getUserLocale()) as Locale;

  const memberships = session?.user.id
    ? await db.query.members.findMany({
        where: eq(members.userId, session.user.id),
        with: { organization: true },
      })
    : [];

  const email = currentUser?.email ?? session?.user.email ?? "";
  const isLdapUser = LDAP_ENABLED && LDAP_DOMAIN.length > 0 && email.toLowerCase().endsWith(`@${LDAP_DOMAIN}`);

  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-6">
        {/* Header Section */}
        <div className="space-y-1">
          <Heading title={t("title")} description={t("description")} icon={<Settings className="h-6 w-6" />} />
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <HashTabs defaultTab="profile" tabs={SETTINGS_TABS} className="mx-auto w-full max-w-6xl">
            <TabsList className="grid h-auto w-full grid-cols-2 gap-1 p-1 md:grid-cols-3 lg:grid-cols-5">
              <TabsTrigger value="profile" className="flex h-auto flex-col items-center gap-1 py-3">
                <User className="h-4 w-4" />
                <span className="text-xs">{t("tabs.profile")}</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="flex h-auto flex-col items-center gap-1 py-3">
                <Shield className="h-4 w-4" />
                <span className="text-xs">{t("tabs.security")}</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex h-auto flex-col items-center gap-1 py-3">
                <Bell className="h-4 w-4" />
                <span className="text-xs">{t("tabs.notifications")}</span>
              </TabsTrigger>
              <TabsTrigger value="organization" className="flex h-auto flex-col items-center gap-1 py-3">
                <Building className="h-4 w-4" />
                <span className="text-xs">{t("tabs.organization")}</span>
              </TabsTrigger>
              <TabsTrigger value="preferences" className="flex h-auto flex-col items-center gap-1 py-3">
                <Globe className="h-4 w-4" />
                <span className="text-xs">{t("tabs.preferences")}</span>
              </TabsTrigger>
            </TabsList>

            {/* Profile Settings */}
            <TabsContent value="profile" className="mt-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t("profile.personal-info")}</CardTitle>
                    <CardDescription>{t("profile.personal-info-desc")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ProfileForm initialName={currentUser?.name ?? session?.user.name ?? ""} email={email} />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t("profile.account")}</CardTitle>
                    <CardDescription>{t("profile.account-desc")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{t("profile.role")}</span>
                      <Badge variant="secondary" className="capitalize">
                        {currentUser?.role ?? session?.user.role ?? "user"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{t("profile.email-verified")}</span>
                      <span>{currentUser?.emailVerified ? t("profile.yes") : t("profile.no")}</span>
                    </div>
                    {currentUser?.createdAt && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{t("profile.member-since")}</span>
                        <span>{new Date(currentUser.createdAt).toLocaleDateString(locale)}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Security Settings */}
            <TabsContent value="security" className="mt-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t("security.change-password")}</CardTitle>
                    <CardDescription>{t("security.change-password-desc")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChangePasswordForm isLdapUser={isLdapUser} />
                  </CardContent>
                </Card>

                {MFA_ENABLED ? <TwoFactorSettings /> : null}

                <Card>
                  <CardHeader>
                    <CardTitle>{t("security.sessions")}</CardTitle>
                    <CardDescription>{t("security.sessions-desc")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ActiveSessionsCard />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Notification Settings */}
            <TabsContent value="notifications" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t("notifications.email-title")}</CardTitle>
                  <CardDescription>{t("notifications.email-desc")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{t("notifications.security-alerts")}</p>
                      <p className="text-muted-foreground text-sm">{t("notifications.security-alerts-desc")}</p>
                    </div>
                    <SecurityAlertsToggle enabled={currentUser?.securityAlertsEnabled ?? true} />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Organization Settings */}
            <TabsContent value="organization" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t("organization.title")}</CardTitle>
                  <CardDescription>{t("organization.desc")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {memberships.length === 0 ? (
                    <div className="py-8 text-center">
                      <Building className="text-muted-foreground mx-auto mb-4 h-12 w-12" />
                      <p className="text-muted-foreground">{t("organization.empty")}</p>
                    </div>
                  ) : (
                    memberships.map((membership) => (
                      <div key={membership.id} className="flex items-center justify-between rounded-md border p-3">
                        <div>
                          <p className="font-medium">{membership.organization.name}</p>
                          <p className="text-muted-foreground text-xs">/{membership.organization.slug}</p>
                        </div>
                        <Badge variant="outline" className="capitalize">
                          {membership.role}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Preferences */}
            <TabsContent value="preferences" className="mt-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t("preferences.appearance")}</CardTitle>
                    <CardDescription>{t("preferences.appearance-desc")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <PreferencesForm locale={locale} />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </HashTabs>
        </div>
      </div>
    </PageContainer>
  );
}
