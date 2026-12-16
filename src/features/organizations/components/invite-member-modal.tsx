"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailIcon, UserPlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { inviteMemberAction } from "@/actions/common/organization-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const inviteMemberSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  role: z.enum(["member", "admin"]),
  message: z.string().optional(),
});

type InviteMemberForm = z.infer<typeof inviteMemberSchema>;

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  organizationId: string;
  traceId: string;
}

export function InviteMemberModal({ isOpen, onClose, organizationId, traceId }: InviteMemberModalProps) {
  const t = useTranslations("dashboard.organization");
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const form = useForm<InviteMemberForm>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: {
      email: "",
      role: "member",
      message: "",
    },
  });

  const onSubmit = (data: InviteMemberForm) => {
    startTransition(async () => {
      try {
        const result = await inviteMemberAction(traceId, organizationId, {
          email: data.email,
          role: data.role,
          message: data.message,
        });

        if (result.code === "00") {
          toast({
            title: t("invite.sent"),
            description: t("invite.sent-desc", { email: data.email }),
          });

          form.reset();
          onClose();
        } else {
          toast({
            title: t("invite.error"),
            description: result.message || t("invite.failed"),
            variant: "destructive",
          });
        }
      } catch {
        toast({
          title: t("invite.error"),
          description: t("invite.failed"),
          variant: "destructive",
        });
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlusIcon className="h-5 w-5" />
            {t("invite.title")}
          </DialogTitle>
          <DialogDescription>{t("invite.desc")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("invite.email-label")}</FormLabel>
                  <FormControl>
                    <Input placeholder="colleague@example.com" type="email" {...field} disabled={isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("invite.role-label")}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isPending}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("invite.role-placeholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="member">{t("invite.role-member")}</SelectItem>
                      <SelectItem value="admin">{t("invite.role-admin")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("invite.message-label")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("invite.message-placeholder")}
                      className="resize-none"
                      {...field}
                      disabled={isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
                {t("invite.cancel")}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <MailIcon className="mr-2 h-4 w-4 animate-spin" />
                    {t("invite.sending")}
                  </>
                ) : (
                  <>
                    <MailIcon className="mr-2 h-4 w-4" />
                    {t("invite.send")}
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
