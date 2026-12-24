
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

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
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

  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState("");
  const [lastActivityRefresh, setLastActivityRefresh] = useState(null);

  const [replyMessage, setReplyMessage] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyNotice, setReplyNotice] = useState(null);

  // Load the lead.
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

  // Load the buyer-specific conversation.
  async function loadActivities({ silent = false } = {}) {
    if (!leadId) return;

    if (!silent) {
      setActivitiesLoading(true);
    }

    try {
      const response = await api.get(`/leads/${leadId}/activities`);
      const result = response.data.data;

      setActivities(Array.isArray(result) ? result : []);
      setActivitiesError("");
      setLastActivityRefresh(new Date());
    } catch (err) {
      setActivitiesError(
        err.response?.data?.error?.message ||
          "Unable to load conversation activity."
      );
    } finally {
      if (!silent) {
        setActivitiesLoading(false);
      }
    }
  }

  // Initial conversation load, automatic refresh and tab-focus refresh.
  useEffect(() => {
    if (lead?.source !== "INSTAGRAM" || !leadId) return;

    let cancelled = false;
    let requestInProgress = false;

    async function refreshConversation(silent = true) {
      if (requestInProgress || cancelled) return;

      requestInProgress = true;

      if (!silent) {
        setActivitiesLoading(true);
      }

      try {
        const response = await api.get(`/leads/${leadId}/activities`);

        if (!cancelled) {
          const result = response.data.data;

          setActivities(Array.isArray(result) ? result : []);
          setActivitiesError("");
          setLastActivityRefresh(new Date());
        }
      } catch (err) {
        if (!cancelled) {
          setActivitiesError(
            err.response?.data?.error?.message ||
              "Unable to load conversation activity."
          );
        }
      } finally {
        requestInProgress = false;

        if (!cancelled && !silent) {
          setActivitiesLoading(false);
        }
      }
    }

    refreshConversation(false);

    const intervalId = window.setInterval(() => {
      refreshConversation(true);
    }, 10000);

    function handleWindowFocus() {
      refreshConversation(true);
    }

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [lead?.source, leadId]);

  function useSuggestedReply() {
    setReplyMessage(lead?.suggestedReply || "");
    setReplyNotice(null);
  }

  function writeMyOwnReply() {
    setReplyMessage("");
    setReplyNotice(null);
  }

  async function sendInstagramReply() {
    const message = replyMessage.trim();

    if (!message) {
      setReplyNotice({
        type: "error",
        message: "Enter a reply message before sending.",
      });
      return;
    }

    if (sendingReply) return;

    setSendingReply(true);
    setReplyNotice(null);

    try {
      const response = await api.post(`/leads/${leadId}/replies`, {
        message,
      });

      const result = response.data.data;

      if (result?.status === "FAILED") {
        setReplyNotice({
          type: "error",
          message:
            result.failureReason ||
            "Instagram did not accept this reply.",
        });
      } else {
        setReplyNotice({
          type: "success",
          message: "Your Instagram reply was sent successfully.",
        });

        setReplyMessage("");

        // Display the newly sent reply in the conversation.
        await loadActivities();
      }
    } catch (err) {
      const code = err.response?.data?.error?.code;
      const messageFromServer =
        err.response?.data?.error?.message ||
        "Unable to send your Instagram reply.";

      if (code === "INSTAGRAM_REPLY_OUTCOME_UNKNOWN") {
        setReplyNotice({
          type: "warning",
          message:
            "LeadPilot could not confirm whether Instagram published this reply. Check the original Instagram comment manually before attempting to send again.",
        });
      } else if (code === "INSTAGRAM_REPLY_HISTORY_SAVE_FAILED") {
        setReplyNotice({
          type: "warning",
          message:
            "Instagram may have accepted your reply, but LeadPilot could not save its history. Check the original Instagram comment manually before attempting to send again.",
        });
      } else {
        setReplyNotice({
          type: "error",
          message: messageFromServer,
        });
      }

      // Refresh in case Instagram accepted the reply.
      await loadActivities();
    } finally {
      setSendingReply(false);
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
                <h2
                  className="lead-details__panel-title"
                  id="contact-information-heading"
                >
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

          <section
            className="lead-details__panel"
            aria-labelledby="qualification-heading"
          >
            <header className="lead-details__panel-header">
              <div>
                <h2
                  className="lead-details__panel-title"
                  id="qualification-heading"
                >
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
                  <strong>{formatLabel(lead.qualificationIntent)}</strong>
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
                    {lead.qualificationReason ||
                      "No qualification reason recorded."}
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

          {isInstagramLead && (
            <section
              className="lead-details__panel lead-details__conversation-panel"
              aria-labelledby="conversation-timeline-heading"
            >
              <header className="lead-details__panel-header">
                <div>
                  <h2
                    className="lead-details__panel-title"
                    id="conversation-timeline-heading"
                  >
                    Conversation
                  </h2>
                  <p className="lead-details__panel-description">
                    Your conversation history with this Instagram buyer.
                  </p>
                </div>

                <div className="lead-details__conversation-header-actions">
                  <span className="lead-details__live-indicator">
                    <span />
                    Auto-refresh on
                  </span>

                  <button
                    className="lead-details__button lead-details__button--secondary"
                    type="button"
                    onClick={() => loadActivities()}
                    disabled={activitiesLoading}
                  >
                    {activitiesLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
              </header>

              <div
                className="lead-details__conversation-messages"
                aria-live="polite"
                aria-relevant="additions text"
              >
                {activitiesError && (
                  <p className="lead-details__reply-notice lead-details__reply-notice--error">
                    {activitiesError}
                  </p>
                )}

                {activitiesLoading && activities.length === 0 ? (
                  <p className="lead-details__conversation-empty">
                    Loading conversation...
                  </p>
                ) : activities.length === 0 ? (
                  <div className="lead-details__conversation-empty">
                    <span className="lead-details__conversation-empty-icon">
                      ◷
                    </span>
                    <strong>No conversation yet</strong>
                    <p>
                      Incoming buyer comments and your replies will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="lead-details__activity-list">
                    {activities.map((activity) => {
                      const isOutgoing = activity.direction === "OUTGOING";

                      return (
                        <article
                          className={`lead-details__activity-item ${
                            isOutgoing
                              ? "lead-details__activity-item--outgoing"
                              : "lead-details__activity-item--incoming"
                          }`}
                          key={activity.id}
                        >
                          <div className="lead-details__activity-header">
                            <span
                              className={`lead-details__activity-direction ${
                                isOutgoing
                                  ? "lead-details__activity-direction--outgoing"
                                  : "lead-details__activity-direction--incoming"
                              }`}
                            >
                              {isOutgoing ? "You" : "Buyer"}
                            </span>

                            <time dateTime={activity.occurredAt}>
                              {formatDateTime(activity.occurredAt)}
                            </time>
                          </div>

                          {!isOutgoing && activity.senderUsername && (
                            <span className="lead-details__activity-username">
                              @
                              {activity.senderUsername.replace(/^@/, "")}
                            </span>
                          )}

                          <p className="lead-details__activity-message">
                            {activity.message}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {lastActivityRefresh && (
                <p className="lead-details__last-refresh">
                  Last updated: {formatDateTime(lastActivityRefresh)}
                </p>
              )}

              <div className="lead-details__conversation-composer">
                <div className="lead-details__composer-heading">
                  <div>
                    <h3>Reply to this conversation</h3>
                    <p>
                      Your reply will be sent as an Instagram comment reply.
                    </p>
                  </div>
                </div>

                {lead.suggestedReply && (
                  <div className="lead-details__composer-suggestion">
                    <div>
                      <span>Suggested reply</span>
                      <p>{lead.suggestedReply}</p>
                    </div>

                    <button
                      className="lead-details__button lead-details__button--secondary"
                      type="button"
                      onClick={useSuggestedReply}
                      disabled={sendingReply}
                    >
                      Use suggestion
                    </button>
                  </div>
                )}

                <label
                  className="lead-details__reply-label"
                  htmlFor="instagram-reply-message"
                >
                  Your message
                </label>

                <textarea
                  id="instagram-reply-message"
                  className="lead-details__reply-textarea"
                  value={replyMessage}
                  onChange={(event) => setReplyMessage(event.target.value)}
                  placeholder="Write your reply..."
                  maxLength={1000}
                  rows={4}
                  disabled={sendingReply}
                />

                <div className="lead-details__reply-footer">
                  <span>{replyMessage.length}/1000 characters</span>

                  <button
                    className="lead-details__button lead-details__button--primary"
                    type="button"
                    onClick={sendInstagramReply}
                    disabled={sendingReply || !replyMessage.trim()}
                  >
                    {sendingReply ? "Sending..." : "Send Reply"}
                  </button>
                </div>

                {replyNotice && (
                  <p
                    className={`lead-details__reply-notice lead-details__reply-notice--${replyNotice.type}`}
                    role="status"
                  >
                    {replyNotice.message}
                  </p>
                )}
              </div>
            </section>
          )}

          <section
            className="lead-details__panel"
            aria-labelledby="lead-information-heading"
          >
            <header className="lead-details__panel-header">
              <div>
                <h2
                  className="lead-details__panel-title"
                  id="lead-information-heading"
                >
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
                  <h2
                    className="lead-details__panel-title"
                    id="lead-notes-heading"
                  >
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
                <h2 className="lead-details__panel-title">Next Follow-up</h2>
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
              {isInstagramLead
                ? "Manage this buyer's Instagram comment conversation and replies here."
                : "This lead's conversation management will be available here."}
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
