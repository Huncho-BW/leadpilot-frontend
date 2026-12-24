
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../../lib/api";
import "../../styles/instagram-dms.css";

function formatMessageTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatConversationTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return formatMessageTime(value);
  }

  return date.toLocaleDateString([], {
    day: "numeric",
    month: "short",
  });
}

function getBuyerName(conversation) {
  return (
    conversation?.buyerUsername ||
    conversation?.lead?.fullName ||
    "Instagram buyer"
  );
}

function getBuyerHandle(conversation) {
  return conversation?.buyerUsername
    ? `@${conversation.buyerUsername.replace(/^@/, "")}`
    : "Instagram conversation";
}

function getLatestMessagePreview(conversation) {
  const message = conversation?.latestMessage;

  if (!message) return "No message preview available";

  if (message.text) return message.text;

  return message.messageType === "TEXT"
    ? "Message"
    : "Attachment";
}

function getQualificationLabel(status) {
  switch (status) {
    case "QUALIFIED":
      return "Qualified lead";
    case "ATTACHED_TO_EXISTING_LEAD":
      return "Linked to lead";
    case "NOT_QUALIFIED":
      return "Not qualified";
    case "PENDING":
      return "Processing";
    default:
      return "Conversation";
  }
}

function isReplyWindowOpen(lastInboundAt) {
  if (!lastInboundAt) return false;

  const lastInbound = new Date(lastInboundAt);

  if (Number.isNaN(lastInbound.getTime())) return false;

  const windowEndsAt =
    lastInbound.getTime() + 24 * 60 * 60 * 1000;

  return Date.now() < windowEndsAt;
}

export default function InstagramDmsPage() {
  const [conversations, setConversations] = useState([]);
  const [selectedConversationId, setSelectedConversationId] =
    useState(null);
  const [messages, setMessages] = useState([]);

  const [search, setSearch] = useState("");
  const [messageText, setMessageText] = useState("");

  const [isLoadingConversations, setIsLoadingConversations] =
    useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [conversationError, setConversationError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [sendError, setSendError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [mobileShowThread, setMobileShowThread] = useState(false);

  const selectedConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation.id === selectedConversationId
      ) || null,
    [conversations, selectedConversationId]
  );

  const replyWindowOpen = isReplyWindowOpen(
    selectedConversation?.lastInboundAt
  );

  const loadConversations = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setIsLoadingConversations(true);
      }

      try {
        const response = await api.get("/instagram-dms/conversations", {
          params: {
            page: 1,
            limit: 50,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        });

        const result = response.data?.data;
        const items = result?.conversations || [];

        setConversations(items);
        setConversationError("");

        setSelectedConversationId((currentId) => {
          if (currentId && items.some((item) => item.id === currentId)) {
            return currentId;
          }

          return items[0]?.id || null;
        });
      } catch (error) {
        setConversationError(
          error.response?.data?.message ||
            "Unable to load Instagram conversations."
        );
      } finally {
        if (!silent) {
          setIsLoadingConversations(false);
        }
      }
    },
    [search]
  );

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadConversations();
    }, 250);

    return () => clearTimeout(timeout);
  }, [loadConversations]);

  // Refresh the conversation list periodically.
  useEffect(() => {
    const interval = setInterval(() => {
      loadConversations({ silent: true });
    }, 15000);

    return () => clearInterval(interval);
  }, [loadConversations]);

  // Load messages whenever the selected conversation changes.
 
useEffect(() => {
  let isMounted = true;

  if (selectedConversationId) {
    async function loadMessages() {
      setIsLoadingMessages(true);
      setMessageError("");

      try {
        const response = await api.get(
          `/instagram-dms/conversations/${selectedConversationId}/messages`,
          {
            params: {
              page: 1,
              limit: 100,
            },
          }
        );

        if (isMounted) {
          setMessages(response.data?.data?.messages || []);
        }
      } catch (error) {
        if (isMounted) {
          setMessageError(
            error.response?.data?.message ||
              "Unable to load this conversation's messages."
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingMessages(false);
        }
      }
    }

    loadMessages();
  }

  return () => {
    isMounted = false;
  };
}, [selectedConversationId]);


  // Refresh the open conversation without resetting its scroll position.
  useEffect(() => {
    if (!selectedConversationId) return;

    const interval = setInterval(async () => {
      try {
        const response = await api.get(
          `/instagram-dms/conversations/${selectedConversationId}/messages`,
          {
            params: {
              page: 1,
              limit: 100,
            },
          }
        );

        setMessages(response.data?.data?.messages || []);
      } catch {
        // Keep the currently displayed messages if a background refresh fails.
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [selectedConversationId]);

  const handleSelectConversation = (conversationId) => {
    setSelectedConversationId(conversationId);
    setMessageText("");
    setSendError("");
    setSuccessMessage("");
    setMobileShowThread(true);
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const text = messageText.trim();

    if (!text || !selectedConversationId || isSending) return;

    if (!replyWindowOpen) {
      setSendError(
        "The 24-hour Instagram messaging window has expired. The buyer must message you again before you can reply."
      );
      return;
    }

    setIsSending(true);
    setSendError("");
    setSuccessMessage("");

    try {
      const response = await api.post(
        `/instagram-dms/conversations/${selectedConversationId}/replies`,
        { message: text }
      );

      const sentMessage = response.data?.data?.message;

      if (sentMessage) {
        setMessages((currentMessages) => {
          const alreadyExists = currentMessages.some(
            (item) =>
              item.instagramMessageId ===
              sentMessage.instagramMessageId
          );

          if (alreadyExists) return currentMessages;

          return [...currentMessages, sentMessage];
        });
      }

      setMessageText("");
      setSuccessMessage("Private reply sent successfully.");

      await loadConversations({ silent: true });
    } catch (error) {
      const code = error.response?.data?.code;

      if (code === "INSTAGRAM_DM_REPLY_OUTCOME_UNKNOWN") {
        setSendError(
          "Instagram's response could not be confirmed. Check the conversation before attempting another reply."
        );
      } else if (
        code === "INSTAGRAM_DM_REPLY_HISTORY_SAVE_FAILED"
      ) {
        setSendError(
          "Instagram accepted the reply, but LeadPilot could not save its history. Do not resend until you check the conversation."
        );
      } else {
        setSendError(
          error.response?.data?.message ||
            "Your private reply could not be sent."
        );
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleBackToConversations = () => {
    setMobileShowThread(false);
  };

  return (
    <section className="instagram-dms">
      <header className="instagram-dms__page-header">
        <div>
          <span className="instagram-dms__eyebrow">
            INSTAGRAM CHANNEL
          </span>

          <h1>Instagram DMs</h1>

          <p>
            Manage private conversations with people messaging your
            Instagram business account.
          </p>
        </div>

        <button
          type="button"
          className="instagram-dms__refresh"
          onClick={() => loadConversations()}
          disabled={isLoadingConversations}
        >
          <span aria-hidden="true">↻</span>
          Refresh
        </button>
      </header>

      <div className="instagram-dms__workspace">
        <aside
          className={`instagram-dms__conversation-panel${
            mobileShowThread ? " instagram-dms__conversation-panel--hidden" : ""
          }`}
        >
          <div className="instagram-dms__conversation-heading">
            <div>
              <h2>Conversations</h2>
              <span>
                {conversations.length}{" "}
                {conversations.length === 1 ? "conversation" : "conversations"}
              </span>
            </div>
          </div>

          <div className="instagram-dms__search">
            <label htmlFor="instagram-dm-search">
              Search conversations
            </label>

            <input
              id="instagram-dm-search"
              type="search"
              placeholder="Search buyer username..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {conversationError && (
            <div className="instagram-dms__inline-error" role="alert">
              {conversationError}
              <button
                type="button"
                onClick={() => loadConversations()}
              >
                Try again
              </button>
            </div>
          )}

          <div className="instagram-dms__conversation-list">
            {isLoadingConversations && conversations.length === 0 ? (
              <div className="instagram-dms__empty">
                Loading conversations...
              </div>
            ) : conversations.length === 0 ? (
              <div className="instagram-dms__empty">
                <span className="instagram-dms__empty-icon">✉</span>
                <strong>No conversations yet</strong>
                <p>
                  Instagram buyer messages will appear here when they
                  reach your connected account.
                </p>
              </div>
            ) : (
              conversations.map((conversation) => {
                const isActive =
                  conversation.id === selectedConversationId;

                return (
                  <button
                    type="button"
                    key={conversation.id}
                    className={`instagram-dms__conversation${
                      isActive
                        ? " instagram-dms__conversation--active"
                        : ""
                    }`}
                    onClick={() =>
                      handleSelectConversation(conversation.id)
                    }
                  >
                    <span className="instagram-dms__avatar">
                      {getBuyerName(conversation)
                        .replace(/^@/, "")
                        .charAt(0)
                        .toUpperCase()}
                    </span>

                    <span className="instagram-dms__conversation-content">
                      <span className="instagram-dms__conversation-top">
                        <strong>{getBuyerName(conversation)}</strong>
                        <time>
                          {formatConversationTime(
                            conversation.lastMessageAt
                          )}
                        </time>
                      </span>

                      <span className="instagram-dms__handle">
                        {getBuyerHandle(conversation)}
                      </span>

                      <span className="instagram-dms__preview">
                        {getLatestMessagePreview(conversation)}
                      </span>

                      <span className="instagram-dms__conversation-meta">
                        <span
                          className={`instagram-dms__status instagram-dms__status--${(
                            conversation.qualificationStatus || "PENDING"
                          ).toLowerCase()}`}
                        >
                          {getQualificationLabel(
                            conversation.qualificationStatus
                          )}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section
          className={`instagram-dms__thread-panel${
            !mobileShowThread ? " instagram-dms__thread-panel--mobile-hidden" : ""
          }`}
        >
          {!selectedConversation ? (
            <div className="instagram-dms__thread-empty">
              <span className="instagram-dms__empty-icon">✉</span>
              <h2>Select a conversation</h2>
              <p>
                Choose a buyer from your conversation list to view their
                private messages.
              </p>
            </div>
          ) : (
            <>
              <header className="instagram-dms__thread-header">
                <button
                  type="button"
                  className="instagram-dms__back"
                  onClick={handleBackToConversations}
                  aria-label="Back to conversations"
                >
                  ←
                </button>

                <span className="instagram-dms__avatar instagram-dms__avatar--large">
                  {getBuyerName(selectedConversation)
                    .replace(/^@/, "")
                    .charAt(0)
                    .toUpperCase()}
                </span>

                <div className="instagram-dms__buyer-details">
                  <h2>{getBuyerName(selectedConversation)}</h2>
                  <span>{getBuyerHandle(selectedConversation)}</span>
                </div>

                {selectedConversation.lead && (
                  <a
                    className="instagram-dms__lead-link"
                    href={`/leads/${selectedConversation.lead.id}`}
                  >
                    View lead
                  </a>
                )}
              </header>

              <div className="instagram-dms__conversation-info">
                <span>
                  {getQualificationLabel(
                    selectedConversation.qualificationStatus
                  )}
                </span>

                {selectedConversation.lead && (
                  <span>
                    Linked to{" "}
                    {selectedConversation.lead.fullName ||
                      "an existing lead"}
                  </span>
                )}
              </div>

              <div className="instagram-dms__messages">
                {isLoadingMessages && messages.length === 0 ? (
                  <div className="instagram-dms__empty">
                    Loading messages...
                  </div>
                ) : messageError ? (
                  <div className="instagram-dms__inline-error" role="alert">
                    {messageError}
                  </div>
                ) : messages.length === 0 ? (
                  <div className="instagram-dms__empty">
                    No retained messages are available for this
                    conversation.
                  </div>
                ) : (
                  <>
                    <div className="instagram-dms__date-divider">
                      <span>Conversation history</span>
                    </div>

                    {messages.map((message) => {
                      const isOutgoing =
                        message.direction === "OUTGOING";

                      return (
                        <div
                          key={
                            message.instagramMessageId ||
                            message.id ||
                            `${message.occurredAt}-${message.direction}`
                          }
                          className={`instagram-dms__message-row${
                            isOutgoing
                              ? " instagram-dms__message-row--outgoing"
                              : ""
                          }`}
                        >
                          <div
                            className={`instagram-dms__message${
                              isOutgoing
                                ? " instagram-dms__message--outgoing"
                                : " instagram-dms__message--incoming"
                            }`}
                          >
                            {message.text ? (
                              <p>{message.text}</p>
                            ) : (
                              <p className="instagram-dms__attachment">
                                {message.messageType === "TEXT"
                                  ? "Message"
                                  : `Instagram ${message.messageType?.toLowerCase() || "attachment"}`}
                              </p>
                            )}

                            <time>
                              {formatMessageTime(message.occurredAt)}
                            </time>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>

              <footer className="instagram-dms__composer-area">
                {sendError && (
                  <div className="instagram-dms__send-error" role="alert">
                    {sendError}
                  </div>
                )}

                {successMessage && (
                  <div
                    className="instagram-dms__send-success"
                    role="status"
                  >
                    {successMessage}
                  </div>
                )}

                {!replyWindowOpen ? (
                  <div className="instagram-dms__window-notice">
                    <strong>Reply window expired</strong>
                    <p>
                      The buyer must send another message before you
                      can reply through Instagram.
                    </p>
                  </div>
                ) : (
                  <form
                    className="instagram-dms__composer"
                    onSubmit={handleSendMessage}
                  >
                    <textarea
                      value={messageText}
                      onChange={(event) =>
                        setMessageText(event.target.value)
                      }
                      placeholder="Write a private reply..."
                      rows={2}
                      maxLength={1000}
                      disabled={isSending}
                    />

                    <div className="instagram-dms__composer-bottom">
                      <span>
                        {messageText.length}/1000
                      </span>

                      <button
                        type="submit"
                        disabled={
                          isSending || !messageText.trim()
                        }
                      >
                        {isSending ? "Sending..." : "Send reply"}
                        <span aria-hidden="true">➤</span>
                      </button>
                    </div>
                  </form>
                )}

                <p className="instagram-dms__privacy-note">
                  Private Instagram DM · Separate from public comment
                  replies.
                </p>
              </footer>
            </>
          )}
        </section>
      </div>
    </section>
  );
}
