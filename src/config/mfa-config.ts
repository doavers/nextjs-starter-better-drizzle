/**
 * MFA switch. When false the Better Auth twoFactor plugin is not loaded,
 * so its endpoints do not exist and enrolled users sign in with password only.
 */
export const MFA_ENABLED = process.env.MFA_ENABLED === "true";
