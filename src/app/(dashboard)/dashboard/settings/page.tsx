import { eq } from "drizzle-orm";
import { Settings, User, Shield, Bell, Building, Globe } from "lucide-react";
import { Metadata } from "next";
import { headers } from "next/headers";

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
          <Heading
            title="Settings"
            description="Manage your account settings, preferences, and organization configuration"
            icon={<Settings className="h-6 w-6" />}
          />
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <HashTabs defaultTab="profile" tabs={SETTINGS_TABS} className="mx-auto w-full max-w-6xl">
            <TabsList className="grid h-auto w-full grid-cols-2 gap-1 p-1 md:grid-cols-3 lg:grid-cols-5">
              <TabsTrigger value="profile" className="flex h-auto flex-col items-center gap-1 py-3">
                <User className="h-4 w-4" />
                <span className="text-xs">Profile</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="flex h-auto flex-col items-center gap-1 py-3">
                <Shield className="h-4 w-4" />
                <span className="text-xs">Security</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex h-auto flex-col items-center gap-1 py-3">
                <Bell className="h-4 w-4" />
                <span className="text-xs">Notifications</span>
              </TabsTrigger>
              <TabsTrigger value="organization" className="flex h-auto flex-col items-center gap-1 py-3">
                <Building className="h-4 w-4" />
                <span className="text-xs">Organization</span>
              </TabsTrigger>
              <TabsTrigger value="preferences" className="flex h-auto flex-col items-center gap-1 py-3">
                <Globe className="h-4 w-4" />
                <span className="text-xs">Preferences</span>
              </TabsTrigger>
            </TabsList>

            {/* Profile Settings */}
            <TabsContent value="profile" className="mt-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Personal Information</CardTitle>
                    <CardDescription>Update your personal details and profile information.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ProfileForm initialName={currentUser?.name ?? session?.user.name ?? ""} email={email} />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Account</CardTitle>
                    <CardDescription>Your current account details.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Role</span>
                      <Badge variant="secondary" className="capitalize">
                        {currentUser?.role ?? session?.user.role ?? "user"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Email verified</span>
                      <span>{currentUser?.emailVerified ? "Yes" : "No"}</span>
                    </div>
                    {currentUser?.createdAt && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Member since</span>
                        <span>{new Date(currentUser.createdAt).toLocaleDateString()}</span>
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
                    <CardTitle>Change Password</CardTitle>
                    <CardDescription>Update your password to keep your account secure.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChangePasswordForm isLdapUser={isLdapUser} />
                  </CardContent>
                </Card>

                {MFA_ENABLED ? <TwoFactorSettings /> : null}

                <Card>
                  <CardHeader>
                    <CardTitle>Active Sessions</CardTitle>
                    <CardDescription>Manage your active login sessions.</CardDescription>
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
                  <CardTitle>Email Notifications</CardTitle>
                  <CardDescription>Configure which email notifications you receive.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Security Alerts</p>
                      <p className="text-muted-foreground text-sm">Get notified about security-related events</p>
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
                  <CardTitle>Organization Settings</CardTitle>
                  <CardDescription>Organizations you belong to and your role in each.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {memberships.length === 0 ? (
                    <div className="py-8 text-center">
                      <Building className="text-muted-foreground mx-auto mb-4 h-12 w-12" />
                      <p className="text-muted-foreground">You are not a member of any organization yet.</p>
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
                    <CardTitle>Appearance</CardTitle>
                    <CardDescription>Customize your dashboard appearance and language.</CardDescription>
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
