import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { recordAudit } from "@/lib/audit";
import { actorFromSession } from "@/lib/audit-actors";
import { auth } from "@/lib/auth";
import { getRequestContext } from "@/lib/request-ip";

export async function GET(request: NextRequest, { params }: { params: Promise<{ invitationId: string }> }) {
  const { invitationId } = await params;

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    const data = await auth.api.acceptInvitation({
      body: {
        invitationId,
      },
      headers: await headers(),
    });

    console.log("Invitation accepted successfully:", data);

    await recordAudit({
      eventType: "invitation.accept",
      category: "invitation",
      action: "accept",
      actor: actorFromSession(session),
      target: { type: "invitation", id: invitationId, label: data?.invitation?.email ?? invitationId },
      metadata: { organizationId: data?.invitation?.organizationId ?? null },
      context: getRequestContext(request.headers),
    });
    // Redirect to invitation status page with success status
    const redirectUrl = new URL(`/invitation/${invitationId}?status=accepted`, request.url);

    // Add additional info as query params if available
    // Note: The actual structure of data depends on what auth.api.acceptInvitation returns
    // For now, we'll add the invitation email if available in the invitation object
    if (data?.invitation?.email) {
      redirectUrl.searchParams.set("email", data.invitation.email);
    }

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error("Error accepting invitation:", error);
    // Redirect to invitation status page with error status
    const redirectUrl = new URL(`/invitation/${invitationId}?status=error`, request.url);
    redirectUrl.searchParams.set("message", "Failed to accept invitation");
    return NextResponse.redirect(redirectUrl);
  }
}
