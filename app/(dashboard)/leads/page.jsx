
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "../../../lib/api";
import AddLeadForm from "./components/AddLeadForm";
import "../../styles/leads.css";

const INITIAL_STATS = {
  total: 0,
  new: 0,
  contacted: 0,
  qualified: 0,
  unqualified: 0,
};

const STATUSES = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "UNQUALIFIED", label: "Unqualified" },
];

const SOURCES = [
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "WEBSITE", label: "Website" },
  { value: "REFERRAL", label: "Referral" },
  { value: "SOCIAL_MEDIA", label: "Social media" },
  { value: "COLD_OUTREACH", label: "Cold outreach" },
  { value: "OTHER", label: "Other" },
];

function formatLabel(value) {
  if (!value) return "—";

  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getLeadName(lead) {
  return (
    lead.fullName ||
    lead.instagramUsername ||
    lead.email ||
    "Unnamed lead"
  );
}

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");

  const [appliedFilters, setAppliedFilters] = useState({
    search: "",
    status: "",
    source: "",
  });

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Load the lead records using the authenticated workspace.
  useEffect(() => {
    let cancelled = false;

    async function loadLeads() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/leads", {
          params: {
            page,
            limit: 20,
            ...(appliedFilters.search && {
              search: appliedFilters.search,
            }),
            ...(appliedFilters.status && {
              status: appliedFilters.status,
            }),
            ...(appliedFilters.source && {
              source: appliedFilters.source,
            }),
          },
        });

        const result = response.data.data;

        if (!cancelled) {
          setLeads(result.leads || []);
          setPagination(result.pagination);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.error?.message ||
              "Unable to load leads. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadLeads();

    return () => {
      cancelled = true;
    };
  }, [page, appliedFilters, reloadKey]);

  // Load workspace-wide counts independently of the current filters.
  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      try {
        const requests = [
          api.get("/leads", { params: { page: 1, limit: 1 } }),
          ...STATUSES.map((item) =>
            api.get("/leads", {
              params: {
                page: 1,
                limit: 1,
                status: item.value,
              },
            })
          ),
        ];

        const responses = await Promise.all(requests);

        if (cancelled) return;

        setStats({
          total: responses[0].data.data.pagination.total,
          new: responses[1].data.data.pagination.total,
          contacted: responses[2].data.data.pagination.total,
          qualified: responses[3].data.data.pagination.total,
          unqualified: responses[4].data.data.pagination.total,
        });
      } catch {
        // The lead list remains usable even if the summary counts fail.
      }
    }

    loadStats();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function handleApplyFilters(event) {
    event.preventDefault();

    setPage(1);
    setAppliedFilters({
      search: search.trim(),
      status,
      source,
    });
  }

  function handleClearFilters() {
    setSearch("");
    setStatus("");
    setSource("");
    setPage(1);
    setAppliedFilters({
      search: "",
      status: "",
      source: "",
    });
  }

  function handleRetry() {
    setReloadKey((current) => current + 1);
  }

  return (
    <main className="leads" aria-labelledby="leads-heading">
      <header className="leads__header">
        <div className="leads__header-content">
          <h1 className="leads__title" id="leads-heading">
            Lead Management
          </h1>
          <p className="leads__description">
            Manage potential customers and track their progress.
          </p>
        </div>

        <a
          className="leads__add-button"
          href="#add-lead-section-heading"
        >
          <span className="leads__add-icon" aria-hidden="true">
            +
          </span>
          Add Lead
        </a>
      </header>

      <section
        className="leads__overview"
        aria-labelledby="lead-overview-heading"
      >
        <div className="leads__section-heading">
          <h2 className="leads__section-title" id="lead-overview-heading">
            Lead Overview
          </h2>
          <p className="leads__section-description">
            Get a quick view of your sales pipeline.
          </p>
        </div>

        <dl className="leads__stats-grid">
          <div className="leads__stat-card leads__stat-card--total">
            <dt className="leads__stat-label">Total Leads</dt>
            <dd className="leads__stat-value">{stats.total}</dd>
            <span className="leads__stat-note">
              All leads in your workspace
            </span>
          </div>

          <div className="leads__stat-card leads__stat-card--new">
            <dt className="leads__stat-label">New Leads</dt>
            <dd className="leads__stat-value">{stats.new}</dd>
            <span className="leads__stat-note">
              Recently added leads
            </span>
          </div>

          <div className="leads__stat-card leads__stat-card--qualified">
            <dt className="leads__stat-label">Qualified Leads</dt>
            <dd className="leads__stat-value">{stats.qualified}</dd>
            <span className="leads__stat-note">
              Leads ready for the next step
            </span>
          </div>

          <div className="leads__stat-card leads__stat-card--follow-up">
            <dt className="leads__stat-label">Awaiting Follow-up</dt>
            <dd className="leads__stat-value">{stats.contacted}</dd>
            <span className="leads__stat-note">
              Leads already contacted
            </span>
          </div>
        </dl>
      </section>

      <section
        className="leads__lifecycle"
        aria-labelledby="lead-lifecycle-heading"
      >
        <header className="leads__section-heading">
          <h2 className="leads__section-title" id="lead-lifecycle-heading">
            Lead Lifecycle
          </h2>
          <p className="leads__section-description">
            Understand the stages a potential customer moves through.
          </p>
        </header>

        <ol className="leads__lifecycle-grid">
          <li className="leads__lifecycle-item leads__lifecycle-item--new">
            <article className="leads__stage-card">
              <span className="leads__stage-indicator" aria-hidden="true" />
              <h3 className="leads__stage-title">New</h3>
              <p className="leads__stage-description">
                Recently added leads.
              </p>
              <strong>{stats.new}</strong>
            </article>
          </li>

          <li className="leads__lifecycle-item leads__lifecycle-item--contacted">
            <article className="leads__stage-card">
              <span className="leads__stage-indicator" aria-hidden="true" />
              <h3 className="leads__stage-title">Contacted</h3>
              <p className="leads__stage-description">
                Leads that have been contacted.
              </p>
              <strong>{stats.contacted}</strong>
            </article>
          </li>

          <li className="leads__lifecycle-item leads__lifecycle-item--qualified">
            <article className="leads__stage-card">
              <span className="leads__stage-indicator" aria-hidden="true" />
              <h3 className="leads__stage-title">Qualified</h3>
              <p className="leads__stage-description">
                Leads that meet the company&apos;s criteria.
              </p>
              <strong>{stats.qualified}</strong>
            </article>
          </li>

          <li className="leads__lifecycle-item leads__lifecycle-item--unqualified">
            <article className="leads__stage-card">
              <span className="leads__stage-indicator" aria-hidden="true" />
              <h3 className="leads__stage-title">Unqualified</h3>
              <p className="leads__stage-description">
                Leads that do not currently meet the criteria.
              </p>
              <strong>{stats.unqualified}</strong>
            </article>
          </li>
        </ol>
      </section>

      <section
        className="leads__list-section"
        aria-labelledby="lead-list-heading"
      >
        <header className="leads__section-heading leads__list-heading">
          <div>
            <h2 className="leads__section-title" id="lead-list-heading">
              All Leads
            </h2>
            <p className="leads__section-description">
              View and organize potential customers.
            </p>
          </div>

          <span className="leads__record-count">
            {pagination.total} leads
          </span>
        </header>

        <form
          className="leads__filters"
          aria-label="Search and filter leads"
          onSubmit={handleApplyFilters}
        >
          <div className="leads__search-field">
            <label className="leads__field-label" htmlFor="lead-search">
              Search leads
            </label>
            <input
              className="leads__input leads__input--search"
              id="lead-search"
              name="search"
              type="search"
              placeholder="Search by name, company, or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="leads__filter-field">
            <label className="leads__field-label" htmlFor="lead-status">
              Filter by status
            </label>
            <select
              className="leads__input leads__select"
              id="lead-status"
              name="status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="leads__filter-field">
            <label className="leads__field-label" htmlFor="lead-source">
              Filter by source
            </label>
            <select
              className="leads__input leads__select"
              id="lead-source"
              name="source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
            >
              <option value="">All sources</option>
              {SOURCES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <button className="leads__filter-button" type="submit">
            Apply Filters
          </button>

          <button
            className="leads__filter-button"
            type="button"
            onClick={handleClearFilters}
          >
            Clear
          </button>
        </form>

        <div className="leads__table-wrapper">
          <table className="leads__table">
            <caption className="leads__table-caption">
              List of potential customers
            </caption>

            <thead className="leads__table-head">
              <tr>
                <th scope="col">Lead Name</th>
                <th scope="col">Company</th>
                <th scope="col">Email</th>
                <th scope="col">Source</th>
                <th scope="col">Status</th>
                <th scope="col">Assigned To</th>
                <th scope="col">Date Added</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>

            <tbody className="leads__table-body">
              {loading ? (
                <tr>
                  <td className="leads__empty-cell" colSpan={8}>
                    Loading leads...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td className="leads__empty-cell" colSpan={8}>
                    <span className="leads__empty-title">{error}</span>
                    <button type="button" onClick={handleRetry}>
                      Try again
                    </button>
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr className="leads__empty-row">
                  <td className="leads__empty-cell" colSpan={8}>
                    <span className="leads__empty-icon" aria-hidden="true">
                      ♧
                    </span>
                    <span className="leads__empty-title">
                      No leads to display
                    </span>
                    <span className="leads__empty-description">
                      {appliedFilters.search ||
                      appliedFilters.status ||
                      appliedFilters.source
                        ? "Try changing your search or filters."
                        : "Add your first lead to start building your pipeline."}
                    </span>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{getLeadName(lead)}</td>
                    <td>{lead.company || "—"}</td>
                    <td>{lead.email || "—"}</td>
                    <td>{formatLabel(lead.source)}</td>
                    <td>{formatLabel(lead.status)}</td>
                    <td>
                      {lead.assignedTo?.fullName ||
                        lead.assignedTo?.email ||
                        "Unassigned"}
                    </td>
                    <td>{formatDate(lead.createdAt)}</td>
                    <td>
                      <Link href={`/leads/${lead.id}`}>
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && !error && pagination.totalPages > 1 && (
          <div className="leads__pagination">
            <button
              type="button"
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>

      <section
        className="leads__create-section"
        aria-labelledby="add-lead-section-heading"
      >
        <header className="leads__section-heading">
          <h2 className="leads__section-title" id="add-lead-section-heading">
            Create a Lead
          </h2>
          <p className="leads__section-description">
            Add a potential customer to your workspace.
          </p>
        </header>

        <div className="leads__form-container">
          <AddLeadForm />
        </div>
      </section>
    </main>
  );
}
