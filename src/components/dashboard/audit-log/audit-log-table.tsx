"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export type AuditLogRow = {
  id: number;
  eventType: string;
  category: string;
  action: string;
  actorEmail: string | null;
  actorId: string | null;
  actorRole: string | null;
  targetType: string | null;
  targetId: string | null;
  targetLabel: string | null;
  ipAddress: string | null;
  createdAt: Date | string;
  changes: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
};

export function AuditLogTable({ rows }: { rows: AuditLogRow[] }) {
  if (rows.length === 0) {
    return <p className="text-muted-foreground py-10 text-center text-sm">No audit events found.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Time</th>
            <th className="px-3 py-2 font-medium">Actor</th>
            <th className="px-3 py-2 font-medium">Event</th>
            <th className="px-3 py-2 font-medium">Target</th>
            <th className="px-3 py-2 font-medium">IP</th>
            <th className="px-3 py-2 font-medium">Details</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t">
              <td className="px-3 py-2 whitespace-nowrap">{new Date(row.createdAt).toLocaleString()}</td>
              <td className="px-3 py-2">{row.actorEmail ?? row.actorId ?? "-"}</td>
              <td className="px-3 py-2">
                <span className="font-mono text-xs">{row.eventType}</span>
              </td>
              <td className="px-3 py-2">{row.targetLabel ?? row.targetId ?? "-"}</td>
              <td className="px-3 py-2 font-mono text-xs">{row.ipAddress ?? "-"}</td>
              <td className="px-3 py-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <button className="text-primary text-xs underline" type="button">
                      View
                    </button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>{row.eventType}</DialogTitle>
                    </DialogHeader>
                    <pre className="bg-muted max-h-96 overflow-auto rounded p-3 text-xs">
                      {JSON.stringify({ changes: row.changes, metadata: row.metadata }, null, 2)}
                    </pre>
                  </DialogContent>
                </Dialog>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
