import { Kanban, Users, LayoutDashboard, Building2, ScrollText, type LucideIcon } from "lucide-react";

import { UserRole } from "@/config/role-config";

export interface NavSubItem {
  title: string;
  i18nKey?: string;
  url: string;
  icon?: LucideIcon;
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
  requiredRole?: UserRole | UserRole[];
}

export interface NavMainItem {
  title: string;
  i18nKey?: string;
  url: string;
  icon?: LucideIcon;
  subItems?: NavSubItem[];
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
  requiredRole?: UserRole | UserRole[]; // Support single role or array of roles
}

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 2,
    label: "Pages",
    items: [
      {
        title: "Dashboard",
        i18nKey: "dashboard",
        url: "/dashboard/default",
        icon: LayoutDashboard,
      },
      // {
      //   title: "Email",
      //   url: "/mail",
      //   icon: Mail,
      //   comingSoon: true,
      // },
      // {
      //   title: "Chat",
      //   url: "/chat",
      //   icon: MessageSquare,
      //   comingSoon: true,
      // },
      // {
      //   title: "Calendar",
      //   url: "/calendar",
      //   icon: Calendar,
      //   comingSoon: true,
      // },
      {
        title: "Kanban",
        i18nKey: "kanban",
        url: "/dashboard/kanban",
        icon: Kanban,
      },
      {
        title: "Users",
        i18nKey: "users",
        url: "/dashboard/user",
        icon: Users,
        requiredRole: [UserRole.SUPERADMIN, UserRole.ADMIN],
        subItems: [
          { title: "Add User", i18nKey: "add-user", url: "/dashboard/user/new", newTab: false },
          { title: "User List", i18nKey: "user-list", url: "/dashboard/user", newTab: false },
        ],
      },
      {
        title: "Organizations",
        i18nKey: "organizations",
        url: "/dashboard/organization",
        icon: Building2,
        subItems: [
          {
            title: "Add Organization",
            i18nKey: "add-organization",
            url: "/dashboard/organization/new",
            newTab: false,
            requiredRole: [UserRole.SUPERADMIN, UserRole.ADMIN, UserRole.USER],
          },
          {
            title: "Organization List",
            i18nKey: "organization-list",
            url: "/dashboard/organization",
            newTab: false,
            requiredRole: [UserRole.SUPERADMIN, UserRole.ADMIN, UserRole.USER],
          },
        ],
      },
      {
        title: "Audit Log",
        i18nKey: "audit-log",
        url: "/dashboard/audit-log",
        icon: ScrollText,
        requiredRole: [UserRole.SUPERADMIN, UserRole.ADMIN],
      },
      // {
      //   title: "Roles",
      //   url: "/roles",
      //   icon: Lock,
      //   comingSoon: true,
      // }
    ],
  },
];
