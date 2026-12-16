"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { updateProfileNameAction } from "@/actions/common/profile-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileForm({ initialName, email }: { initialName: string; email: string }) {
  const [name, setName] = useState(initialName);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateProfileNameAction(name);
      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="profile-name">Full Name</Label>
        <Input
          id="profile-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name"
          disabled={pending}
          required
          minLength={2}
          maxLength={100}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="profile-email">Email Address</Label>
        <Input id="profile-email" type="email" value={email} disabled readOnly />
      </div>
      <Button type="submit" disabled={pending || name.trim() === initialName}>
        {pending ? "Saving..." : "Save Changes"}
      </Button>
    </form>
  );
}
