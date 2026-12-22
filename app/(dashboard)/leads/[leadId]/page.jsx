
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import api from "../../../../lib/api";
import "../../../styles/lead-details.css";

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
    month: "long",
    year: "numeric",
  }).format(date);
}

function getStatusClass(status) {
  const allowed = ["NEW", "CONTACTED", "QUALIFIED", "UNQUALIFIED"];
  const normalized = allowed.includes(status) ? status.toLowerCase() : "new";

  return `lead-details__status lead-details__status--${normalized}`;
}

export default function LeadDetailsPage() {
  const params = useParams();
  const leadId = params.leadId;

  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadLead() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(`/leads/${leadId}`);

        if (!cancelled) {
          setLead(response.data.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.error?.message ||
              "Unable to load this lead. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (leadId) loadLead();

    return () => {
      cancelled = true;
    };
  }, [leadId]);

  async function copySuggestedReply() {
    if (!lead?.suggestedReply) return;

    try {
      await navigator.clipboard.writeText(lead.suggestedReply);
      setCopyMessage("Suggested reply copied.");
    } catch {
      setCopyMessage("Unable to copy. Please select and copy the text.");
    }
  }

  if (loading) {
    return (
      <main className="lead-details">
        <p>Loading lead information...</p>
      </main>
    );
  }

  if (error || !lead) {
    return (
      <main className="lead-details">
        <Link className="lead-details__breadcrumb-link" href="/leads">
          ← Back to Leads
        </Link>
        <section className="lead-details__panel">
          <h1 className="lead-details__panel-title">
            Unable to display lead
          </h1>
          <p className="lead-details__panel-description">
            {error || "This lead could not be found."}
          </p>
        </section>
      </main>
    );
  }

  const leadName =
    lead.fullName ||
    lead.instagramUsername ||
    lead.email ||
    "Unnamed lead";

  const assignedTo =
    lead.assignedTo?.fullName ||
    lead.assignedTo?.email ||
    "Unassigned";

  const isInstagramLead = lead.source === "INSTAGRAM";

  return (
    <main className="lead-details" aria-labelledby="lead-details-heading">
      <header className="lead-details__header">
        <nav className="lead-details__breadcrumb" aria-label="Breadcrumb">
          <Link className="lead-details__breadcrumb-link" href="/leads">
            All Leads
          </Link>
          <span className="lead-details__breadcrumb-separator">/</span>
          <span className="lead-details__breadcrumb-current">
            {leadName}
          </span>
        </nav>

        <div className="lead-details__header-main">
          <div className="lead-details__heading-group">
            <div className="lead-details__title-row">
              <h1 className="lead-details__title" id="lead-details-heading">
                {leadName}
              </h1>
              <span className={getStatusClass(lead.status)}>
                {formatLabel(lead.status)}
              </span>
            </div>

            <p className="lead-details__description">
              Manage customer information, qualification insights and next
              steps for this lead.
            </p>
          </div>

          <div className="lead-details__header-actions">
            <Link
              className="lead-details__button lead-details__button--secondary"
              href="/leads"
            >
              Back to Leads
            </Link>
          </div>
        </div>
      </header>

      <section className="lead-details__summary" aria-label="Lead summary">
        <article className="lead-details__summary-card">
          <span className="lead-details__summary-label">Lead Status</span>
          <strong className="lead-details__summary-value">
            {formatLabel(lead.status)}
          </strong>
          <span className="lead-details__summary-hint">
            Current lifecycle stage
          </span>
        </article>

        <article className="lead-details__summary-card">
          <span className="lead-details__summary-label">Lead Source</span>
          <strong className="lead-details__summary-value">
            {formatLabel(lead.source)}
          </strong>
          <span className="lead-details__summary-hint">
            How this lead originated
          </span>
        </article>

        <article className="lead-details__summary-card">
          <span className="lead-details__summary-label">Assigned To</span>
          <strong className="lead-details__summary-value">
            {assignedTo}
          </strong>
          <span className="lead-details__summary-hint">
            Responsible salesperson
          </span>
        </article>

        <article className="lead-details__summary-card">
          <span className="lead-details__summary-label">Date Added</span>
          <strong className="lead-details__summary-value">
            {formatDate(lead.createdAt)}
          </strong>
          <span className="lead-details__summary-hint">
            Lead creation date
          </span>
        </article>
      </section>

      <div className="lead-details__content">
        <div className="lead-details__main-column">
          <section
            className="lead-details__panel"
            aria-labelledby="contact-information-heading"
          >
            <header className="lead-details__panel-header">
              <div>
                <h2 className="lead-details__panel-title" id="contact-information-heading">
                  Contact Information
                </h2>
                <p className="lead-details__panel-description">
                  Personal and business contact details.
                </p>
              </div>
            </header>

            <dl className="lead-details__info-grid">
              <div className="lead-details__info-item">
                <dt>Full Name</dt>
                <dd>{lead.fullName || lead.instagramUsername || "—"}</dd>
              </div>

              <div className="lead-details__info-item">
                <dt>Email Address</dt>
                <dd>{lead.email || "Not provided"}</dd>
              </div>

              <div className="lead-details__info-item">
                <dt>Phone Number</dt>
                <dd>{lead.phone || "Not provided"}</dd>
              </div>

              <div className="lead-details__info-item">
                <dt>Company</dt>
                <dd>{lead.company || "—"}</dd>
              </div>

              {isInstagramLead && (
                <>
                  <div className="lead-details__info-item">
                    <dt>Instagram Username</dt>
                    <dd>
                      {lead.instagramUsername
                        ? `@${lead.instagramUsername.replace(/^@/, "")}`
                        : "Not available"}
                    </dd>
                  </div>

                  <div className="lead-details__info-item">
                    <dt>Media Type</dt>
                    <dd>{formatLabel(lead.mediaProductType)}</dd>
                  </div>
                </>
              )}
            </dl>
          </section>

          {isInstagramLead && (
            <section
              className="lead-details__panel"
              aria-labelledby="original-message-heading"
            >
              <header className="lead-details__panel-header">
                <div>
                  <h2 className="lead-details__panel-title" id="original-message-heading">
                    Original Instagram Comment
                  </h2>
                  <p className="lead-details__panel-description">
                    The comment that brought this potential customer into
                    LeadPilot.
                  </p>
                </div>
                <span className="lead-details__source-label">
                  Instagram
                </span>
              </header>

              <div className="lead-details__original-message">
                <p>{lead.originalMessage || "Original comment unavailable."}</p>
                <span>
                  {lead.instagramUsername
                    ? `@${lead.instagramUsername.replace(/^@/, "")}`
                    : "Instagram user"}
                </span>
              </div>
            </section>
          )}

          <section
            className="lead-details__panel"
            aria-labelledby="qualification-heading"
          >
            <header className="lead-details__panel-header">
              <div>
                <h2 className="lead-details__panel-title" id="qualification-heading">
                  Lead Qualification Insights
                </h2>
                <p className="lead-details__panel-description">
                  Why LeadPilot identified this person as a potential customer.
                </p>
              </div>
            </header>

            {lead.qualificationIntent ? (
              <div className="lead-details__qualification">
                <div className="lead-details__qualification-item">
                  <span className="lead-details__summary-label">
                    Detected Intent
                  </span>
                  <strong>
                    {formatLabel(lead.qualificationIntent)}
                  </strong>
                </div>

                <div className="lead-details__qualification-item">
                  <span className="lead-details__summary-label">
                    Qualification Confidence
                  </span>
                  <strong>
                    {typeof lead.qualificationConfidence === "number"
                      ? `${Math.round(lead.qualificationConfidence * 100)}%`
                      : "Not available"}
                  </strong>
                </div>

                <div className="lead-details__qualification-item">
                  <span className="lead-details__summary-label">
                    Why this lead was selected
                  </span>
                  <p>
                    {lead.qualificationReason || "No qualification reason recorded."}
                  </p>
                </div>

                <div className="lead-details__qualification-item">
                  <span className="lead-details__summary-label">
                    Suggested Next Step
                  </span>
                  <p>
                    {lead.suggestedNextStep || "No next step available."}
                  </p>
                </div>
              </div>
            ) : (
              <p className="lead-details__panel-description">
                No qualification insights are available for this lead.
              </p>
            )}
          </section>

          {lead.suggestedReply && (
            <section
              className="lead-details__panel"
              aria-labelledby="suggested-reply-heading"
            >
              <header className="lead-details__panel-header">
                <div>
                  <h2 className="lead-details__panel-title" id="suggested-reply-heading">
                    Suggested Reply
                  </h2>
                  <p className="lead-details__panel-description">
                    A suggested response based on the customer&apos;s original
                    comment.
                  </p>
                </div>
              </header>

              <div className="lead-details__suggested-reply">
                <p>{lead.suggestedReply}</p>
              </div>

              <button
                className="lead-details__button lead-details__button--secondary"
                type="button"
                onClick={copySuggestedReply}
              >
                Copy Suggested Reply
              </button>

              {copyMessage && (
                <p className="lead-details__copy-message" role="status">
                  {copyMessage}
                </p>
              )}
            </section>
          )}

          <section
            className="lead-details__panel"
            aria-labelledby="lead-information-heading"
          >
            <header className="lead-details__panel-header">
              <div>
                <h2 className="lead-details__panel-title" id="lead-information-heading">
                  Lead Information
                </h2>
                <p className="lead-details__panel-description">
                  Additional CRM information.
                </p>
              </div>
            </header>

            <dl className="lead-details__info-grid">
              <div className="lead-details__info-item">
                <dt>Capture Method</dt>
                <dd>{formatLabel(lead.captureMethod)}</dd>
              </div>

              <div className="lead-details__info-item">
                <dt>Lead Source</dt>
                <dd>{formatLabel(lead.source)}</dd>
              </div>

              <div className="lead-details__info-item">
                <dt>Created</dt>
                <dd>{formatDate(lead.createdAt)}</dd>
              </div>

              <div className="lead-details__info-item">
                <dt>Last Updated</dt>
                <dd>{formatDate(lead.updatedAt)}</dd>
              </div>
            </dl>
          </section>

          {lead.notes && (
            <section
              className="lead-details__panel"
              aria-labelledby="lead-notes-heading"
            >
              <header className="lead-details__panel-header">
                <div>
                  <h2 className="lead-details__panel-title" id="lead-notes-heading">
                    Notes
                  </h2>
                </div>
              </header>
              <p>{lead.notes}</p>
            </section>
          )}
        </div>

        <aside className="lead-details__side-column">
          <section className="lead-details__panel">
            <header className="lead-details__panel-header">
              <div>
                <h2 className="lead-details__panel-title">
                  Next Follow-up
                </h2>
                <p className="lead-details__panel-description">
                  Recommended action for this lead.
                </p>
              </div>
            </header>

            <div className="lead-details__follow-up-empty">
              <span className="lead-details__follow-up-icon">◷</span>
              <p>
                {lead.suggestedNextStep ||
                  "No follow-up recommendation available."}
              </p>
            </div>
          </section>

          <section className="lead-details__panel">
            <header className="lead-details__panel-header">
              <div>
                <h2 className="lead-details__panel-title">
                  Conversation Status
                </h2>
                <p className="lead-details__panel-description">
                  Current CRM status of this lead.
                </p>
              </div>
            </header>

            <span className={getStatusClass(lead.status)}>
              {formatLabel(lead.status)}
            </span>

            <p className="lead-details__panel-description">
              Status updates and Instagram replies will be connected in the
              next implementation stage.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
