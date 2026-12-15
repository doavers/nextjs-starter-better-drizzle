"use client";

import { MotionConfig, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { BrandPanel, type BrandPanelProps } from "@/components/auth/layout/brand-panel";
import { pageEnter } from "@/components/auth/motion/auth-variants";

/** Order of the sign-in flow; travel along it slides forward, against it slides back. */
const FLOW = ["/auth/login", "/auth/register", "/auth/forgot-password", "/auth/new-password", "/auth/two-factor"];

function useFlow(pathname: string) {
  const [flow, setFlow] = useState({ pathname, direction: 1, navigated: false });

  // Adjusting state during render is the documented React pattern for deriving
  // a value from the previous props.
  if (flow.pathname !== pathname) {
    const from = FLOW.indexOf(flow.pathname);
    const to = FLOW.indexOf(pathname);
    setFlow({ pathname, direction: from > to && to !== -1 ? -1 : 1, navigated: true });
  }

  return flow;
}

export function AuthShell({ brand, children }: { brand: BrandPanelProps; children: ReactNode }) {
  const pathname = usePathname();
  // The first paint has its own choreography inside the page; only later navigations slide in.
  const { direction, navigated } = useFlow(pathname);

  return (
    <MotionConfig reducedMotion="user">
      {/* `overflow-x-clip` keeps the panel's entrance from flashing a horizontal scrollbar on narrow widths. */}
      <main className="mx-auto max-w-screen-xl overflow-x-clip px-4">
        <div className="grid h-dvh justify-center p-2 lg:grid-cols-2">
          <div className="relative order-1 flex h-full">
            <motion.div
              key={pathname}
              custom={direction}
              variants={pageEnter}
              initial={navigated ? "initial" : false}
              animate="animate"
              className="relative h-full w-full"
            >
              {children}
            </motion.div>
          </div>
          <BrandPanel {...brand} />
        </div>
      </main>
    </MotionConfig>
  );
}
