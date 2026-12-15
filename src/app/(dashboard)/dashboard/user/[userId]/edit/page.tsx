/* eslint-disable @typescript-eslint/no-explicit-any */
import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { v4 as uuidv4 } from "uuid";

import { getUserByIdAction } from "@/actions/common/user-action";
import FormCardSkeleton from "@/components/dashboard/form/form-card-skeleton";
import PageContainer from "@/components/dashboard/layout/page-container";
import { Button } from "@/components/ui/button";
import UserForm from "@/features/users/components/user-form";
import { requireAdmin } from "@/lib/server-access-control";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { userId } = await params;
  return { title: userId === "new" ? "Dashboard : Add User" : "Dashboard : Edit User" };
}

type PageProps = { params: Promise<{ userId: string }> };

export default async function EditUserPage(props: PageProps) {
  // Require admin or superadmin role to access user management
  await requireAdmin();

  const traceId = uuidv4();
  const params = await props.params;
  const isNew = params.userId === "new";

  // Fetch user data for editing
  const userResult = isNew ? null : await getUserByIdAction(traceId, params.userId);

  if (!isNew && !userResult?.data) {
    // Redirect to user list with an error message or show not found page
    return (
      <PageContainer scrollable>
        <div className="flex-1 space-y-4">
          <div className="flex flex-col items-center justify-center space-y-4 py-12">
            <h1 className="text-2xl font-semibold">User Not Found</h1>
            <p className="text-muted-foreground">
              The user you&apos;re trying to edit doesn&apos;t exist or you don&apos;t have permission to access it.
            </p>
            <Button asChild>
              <Link href="/dashboard/user">Go Back</Link>
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer scrollable>
      <div className="flex-1 space-y-4">
        <Suspense fallback={<FormCardSkeleton />}>
          <UserForm initialData={(userResult?.data ?? null) as any} pageTitle={isNew ? "Add New User" : "Edit User"} />
        </Suspense>
      </div>
    </PageContainer>
  );
}
