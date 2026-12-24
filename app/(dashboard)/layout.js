
"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import api from "../../lib/api";
import FloatingAI from "../components/ai/FloatingAI";
import "../styles/dashboard-layout.css";
import "../styles/ai.css";

const workspaceNavigation = [
  { label: "Overview", href: "/dashboard" },
  { label: "Customers", href: "/customers" },
  { label: "Leads", href: "/leads" },
  { label: "Instagram DMs", href: "/instagram-dms" },
  { label: "Lead Assignment", href: "/lead-assignments" },
  { label: "Contacts", href: "/contacts" },
  { label: "Deals", href: "/deals" },
  { label: "Activities", href: "/activities" },
  { label: "Reports", href: "/reports" },
  { label: "AI Automation", href: "/ai-automation" },
];

const administrationNavigation = [
  { label: "Settings", href: "/settings" },
];

function DashboardSidebar() {
  const pathname = usePathname();

  function getLinkProps(href) {
    const isActive =
      pathname === href ||
      (href !== "/dashboard" && pathname.startsWith(`${href}/`));

    return {
      className: `dashboard-sidebar__link${
        isActive ? " dashboard-sidebar__link--active" : ""
      }`,
      "aria-current": isActive ? "page" : undefined,
    };
  }

  function renderNavigation(items) {
    return items.map((item) => (
      <li key={item.href}>
        <Link href={item.href} {...getLinkProps(item.href)}>
          {item.label}
        </Link>
      </li>
    ));
  }

  return (
    <aside className="dashboard-sidebar">
      <header className="dashboard-sidebar__brand">
        <h1>CRM</h1>
        <p>Customer Relationship Management</p>
      </header>

      <nav className="dashboard-sidebar__nav" aria-label="Main navigation">
        <h2>Workspace</h2>
        <ul>{renderNavigation(workspaceNavigation)}</ul>
      </nav>

      <nav
        className="dashboard-sidebar__nav dashboard-sidebar__nav--admin"
        aria-label="Workspace administration"
      >
        <h2>Administration</h2>
        <ul>{renderNavigation(administrationNavigation)}</ul>
      </nav>
    </aside>
  );
}

export default function DashboardLayout({ children }) {
  const router = useRouter();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState(null);
  const [workspace, setWorkspace] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function checkAuthentication() {
      try {
        const response = await api.get("/auth/me");

        const data = response.data?.data;
        const authenticatedUser = data?.user;
        const selectedOrganizationId = data?.selectedOrganizationId;

        if (!authenticatedUser) {
          throw new Error("User information was not returned.");
        }

        const activeMembership = authenticatedUser.memberships?.find(
          (membership) =>
            membership.organization?.id === selectedOrganizationId
        );

        if (!activeMembership) {
          throw new Error("Active workspace could not be identified.");
        }

        if (isMounted) {
          setUser(authenticatedUser);
          setWorkspace(activeMembership.organization);
          setIsAuthenticated(true);
        }
      } catch (error) {
        if (isMounted) {
          router.replace("/login");
        }
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      }
    }

    checkAuthentication();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (isCheckingAuth || !isAuthenticated || !user || !workspace) {
    return null;
  }

  return (
    <>
      <div className="dashboard-layout">
        <Suspense
          fallback={
            <aside
              className="dashboard-sidebar"
              aria-label="Loading navigation"
            />
          }
        >
          <DashboardSidebar />
        </Suspense>

        <div className="dashboard-main">
          <header className="dashboard-topbar">
            <div className="dashboard-topbar__workspace">
              <p>Current workspace</p>
              <p>{workspace.name}</p>
            </div>

            <div className="dashboard-topbar__search">
              <form action="/search">
                <label htmlFor="crm-search">Search CRM</label>
                <input
                  id="crm-search"
                  name="q"
                  type="search"
                  placeholder="Search..."
                />
              </form>
            </div>

            <div className="dashboard-topbar__actions">
              <button type="button">Notifications</button>
              <button type="button" title={user.fullName}>
                {user.fullName}
              </button>
            </div>
          </header>

          <main className="dashboard-main__content">
            {children}
          </main>
        </div>
      </div>

      <FloatingAI />
    </>
  );
}
