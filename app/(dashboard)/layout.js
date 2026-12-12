
"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import api from "../../lib/api";
import FloatingAI from "../components/ai/FloatingAI";
import "../styles/dashboard-layout.css";
import "../styles/ai.css";

function DashboardSidebar() {
  const pathname = usePathname();

  function getLinkProps(href) {
    const isActive =
      pathname === href ||
      (href !== "/dashboard" && pathname.startsWith(`${href}/`));

    return {
      className: `dashboard-sidebar__link${isActive ? " dashboard-sidebar__link--active" : ""}`,
      "aria-current": isActive ? "page" : undefined,
    };
  }

  return (
    <aside className="dashboard-sidebar">
      <header className="dashboard-sidebar__brand">
        <h1>CRM</h1>
        <p>Customer Relationship Management</p>
      </header>

      <nav className="dashboard-sidebar__nav" aria-label="Main navigation">
        <h2>Workspace</h2>
        <ul>
          <li>
            <Link href="/dashboard" {...getLinkProps("/dashboard")}>
              Overview
            </Link>
          </li>
          <li>
            <Link href="/customers" {...getLinkProps("/customers")}>
              Customers
            </Link>
          </li>
          <li>
            <Link href="/leads" {...getLinkProps("/leads")}>
              Leads
            </Link>
          </li>
          <li>
            <Link href="/lead-assignments" {...getLinkProps("/lead-assignments")}>
              Lead Assignment
            </Link>
          </li>
          <li>
            <Link href="/contacts" {...getLinkProps("/contacts")}>
              Contacts
            </Link>
          </li>
          <li>
            <Link href="/deals" {...getLinkProps("/deals")}>
              Deals
            </Link>
          </li>
          <li>
            <Link href="/activities" {...getLinkProps("/activities")}>
              Activities
            </Link>
          </li>
          <li>
            <Link href="/reports" {...getLinkProps("/reports")}>
              Reports
            </Link>
          </li>
          <li>
            <Link href="/ai-automation" {...getLinkProps("/ai-automation")}>
              AI Automation
            </Link>
          </li>
        </ul>
      </nav>

      <nav
        className="dashboard-sidebar__nav dashboard-sidebar__nav--admin"
        aria-label="Workspace administration"
      >
        <h2>Administration</h2>
        <ul>
          <li>
            <Link href="/settings" {...getLinkProps("/settings")}>
              Settings
            </Link>
          </li>
        </ul>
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
