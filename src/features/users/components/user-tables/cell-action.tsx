"use client";

import { EditIcon, EllipsisIcon, TrashIcon, EyeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { v4 as uuidv4 } from "uuid";

import { deleteUserAction } from "@/actions/common/user-action";
import { AlertModal } from "@/components/modal/alert-modal";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import UserType from "@/types/common/user-type";

import { ActionMode } from "./options";

interface CellActionProps {
  data: UserType;
  mode?: ActionMode;
}

export const CellAction: React.FC<CellActionProps> = ({ data, mode = "normal" }) => {
  const t = useTranslations("dashboard.users");
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const onConfirm = async () => {
    startTransition(async () => {
      try {
        const traceId = uuidv4();
        const result = await deleteUserAction(traceId, data.id);

        if (result.code === "00") {
          toast({
            title: t("actions.success-title"),
            description: t("actions.deleted"),
          });
          router.refresh();
        } else {
          toast({
            title: t("actions.error-title"),
            description: result.message || t("actions.delete-failed"),
            variant: "destructive",
          });
        }
      } catch {
        toast({
          title: "Error",
          description: "An unexpected error occurred.",
          variant: "destructive",
        });
      } finally {
        setOpen(false);
      }
    });
  };

  const handleView = () => {
    router.push(`/dashboard/user/${data.id}/view`);
  };

  const handleEdit = () => {
    router.push(`/dashboard/user/${data.id}`);
  };

  const handleDelete = () => {
    setOpen(true);
  };

  return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={isPending}
        title={t("actions.delete-title")}
        description={t("actions.delete-desc", { name: data.name })}
      />
      {mode === "dropdown" ? (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0" disabled={isPending}>
              <span className="sr-only">{t("actions.open-menu")}</span>
              <EllipsisIcon className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t("actions.actions")}</DropdownMenuLabel>
            <DropdownMenuItem onClick={handleView}>
              <EyeIcon className="mr-2 h-4 w-4" />
              {t("actions.view-details")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleEdit}>
              <EditIcon className="mr-2 h-4 w-4" />
              {t("actions.edit-user")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleDelete} className="text-red-600 focus:text-red-600" disabled={isPending}>
              <TrashIcon className="mr-2 h-4 w-4" />
              {t("actions.delete-user")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={handleView}
            disabled={isPending}
            title={t("actions.view-details")}
          >
            <EyeIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={handleEdit}
            disabled={isPending}
            title={t("actions.edit-user")}
          >
            <EditIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-600"
            onClick={handleDelete}
            disabled={isPending}
            title={t("actions.delete-user")}
          >
            <TrashIcon className="h-4 w-4" />
          </Button>
        </div>
      )}
    </>
  );
};
