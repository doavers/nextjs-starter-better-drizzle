import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import { handleAuthPost } from "@/lib/auth/login-failure-audit";

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(request: Request) {
  return handleAuthPost(request, handlers.POST);
}
