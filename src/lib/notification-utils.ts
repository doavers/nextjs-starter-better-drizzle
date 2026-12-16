export type NewIpDecision = "known" | "first" | "new";

export const classifyNewIp = ({ knownIps, ip }: { knownIps: string[]; ip: string }): NewIpDecision => {
  if (knownIps.includes(ip)) return "known";
  return knownIps.length === 0 ? "first" : "new";
};
