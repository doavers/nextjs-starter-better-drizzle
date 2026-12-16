"use client";

import { useEffect, useState } from "react";

import { Tabs } from "@/components/ui/tabs";

export function HashTabs({
  defaultTab,
  tabs,
  className,
  children,
}: {
  defaultTab: string;
  tabs: string[];
  className?: string;
  children: React.ReactNode;
}) {
  const [value, setValue] = useState(defaultTab);

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (tabs.includes(hash)) {
        setValue(hash);
        return;
      }
      setValue(defaultTab);
      window.history.replaceState(null, "", `#${defaultTab}`);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [tabs, defaultTab]);

  const handleValueChange = (next: string) => {
    setValue(next);
    window.history.replaceState(null, "", `#${next}`);
  };

  return (
    <Tabs value={value} onValueChange={handleValueChange} className={className}>
      {children}
    </Tabs>
  );
}
