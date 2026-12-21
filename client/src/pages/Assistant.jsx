import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import MarkdownMessage from "../components/MarkdownMessage";

import {
  ArrowRightIcon,
  AssistantIcon,
  SparkIcon,
} from "../components/Icons";

const initialMessages = [
  {
    id: 1,
    sender: "ai",
    text: "Hello! I’m VivaMate AI. How can I help you with your studies today?",
    time: "Now",
  },
];

function Assistant() {
  const { user } = useAuth();
  const [messages, setMessages] = useState(initialMessages);
  const [conversationId, setConversationId] = useState(null);

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [aiStatus, setAiStatus] = useState("checking");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    let active = true;
    apiRequest("/conversations")
      .then(({ conversations = [] }) => {
        if (!active) return;
        if (conversations.length) {
          const latest = conversations[0];
          setConversationId(latest.id);
          setMessages(latest.messages.map((item, index) => ({ id: `${latest.id}-${index}`, sender: item.role === "user" ? "user" : "ai", text: item.content, time: new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) })));
          return;
        }
        const legacyKey = `vivaMateChatMessages:${user?.id || "guest"}`;
        let legacyMessages = [];
        try { legacyMessages = JSON.parse(localStorage.getItem(legacyKey) || "[]"); } catch { /* Ignore damaged legacy browser data. */ }
        const validMessages = Array.isArray(legacyMessages) ? legacyMessages.filter((item) => ['user', 'ai'].includes(item.sender) && typeof item.text === "string" && item.text.trim() && !item.retryText).slice(-100) : [];
        if (!validMessages.length) return;
        return apiRequest("/conversations", { method: "POST", body: { messages: validMessages.map((item) => ({ role: item.sender === "user" ? "user" : "assistant", content: item.text })) } })
          .then(({ conversation }) => {
            if (!active) return;
            setConversationId(conversation.id);
            setMessages(conversation.messages.map((item, index) => ({ id: `${conversation.id}-${index}`, sender: item.role === "user" ? "user" : "ai", text: item.content, time: "Earlier" })));
            localStorage.removeItem(legacyKey);
          });
      })
      .catch(() => {})
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    apiRequest("/health")
      .then((status) => active && setAiStatus(status.aiConfigured ? "ready" : "missing-key"))
      .catch(() => active && setAiStatus("offline"));
    return () => { active = false; };
  }, []);

  const sendMessage = async (event, retryText = "") => {
    event?.preventDefault();

    const cleanInput = (retryText || input).trim();

    if (!cleanInput || isTyping) return;
    const messageIdBase = messages.length + 1;

    const userMessage = {
      id: messageIdBase,
      sender: "user",
      text: cleanInput,
      time: "Now",
    };

    if (!retryText) setMessages((previous) => [...previous, userMessage]);
    if (!retryText) setInput("");
    setIsTyping(true);

    try {
      const result = await apiRequest("/ai/chat", {
        method: "POST",
        body: { message: cleanInput, conversationId },
      });
      if (result.conversationId) setConversationId(result.conversationId);
      const aiMessage = {
        id: messageIdBase + 1,
        sender: "ai",
        text: result.reply,
        time: "Now",
      };
      setMessages((previous) => [...previous.filter((item) => item.retryText !== cleanInput), aiMessage]);
    } catch (error) {
      setMessages((previous) => [...previous, {
        id: messageIdBase + 1,
        sender: "ai",
        text: error.message || "The AI service is unavailable right now. Please try again later.",
        time: "Now",
        retryText: cleanInput,
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const clearChat = async () => {
    const shouldClear = window.confirm(
      "Clear the complete conversation?"
    );

    if (!shouldClear) return;
    try {
      if (conversationId) await apiRequest(`/conversations/${conversationId}`, { method: "DELETE" });
      setConversationId(null);
      setMessages(initialMessages);
    } catch (error) { window.alert(error.message || "The conversation could not be cleared."); }
  };

  const suggestedQuestions = [
    "Explain machine learning",
    "Create a study plan",
    "What is React?",
    "Explain data structures",
  ];

  return (
    <div className="assistant-page">
      <section className="assistant-intro">
        <div>
          <span className="page-eyebrow">INTELLIGENT LEARNING</span>
          <h2>Meet your AI study companion</h2>
          <p>
            Ask questions, understand concepts, and get guidance
            whenever you need it.
          </p>
        </div>

        <div className={`assistant-status ${aiStatus !== "ready" && aiStatus !== "checking" ? "assistant-status-offline" : ""}`}>
          <span />
          {aiStatus === "checking" ? "Checking AI service" : aiStatus === "ready" ? "Groq AI ready" : aiStatus === "missing-key" ? "Groq key required" : "Backend unavailable"}
        </div>
      </section>

      <section className="assistant-layout">
        <aside className="assistant-sidebar">
          <div className="assistant-profile-card">
            <div className="assistant-large-icon"><AssistantIcon size={32} /></div>
            <h3>VivaMate AI</h3>
            <p>Your personal academic assistant.</p>
          </div>

          <div className="assistant-side-section">
            <span>QUICK PROMPTS</span>

            {suggestedQuestions.map((question) => (
              <button
                key={question}
                onClick={() => setInput(question)}
              >
                <span><SparkIcon size={12} /></span>
                {question}
              </button>
            ))}
          </div>

          <button className="clear-chat-button" onClick={clearChat}>
            <span><ArrowRightIcon size={12} /></span>
            Clear conversation
          </button>
        </aside>

        <div className="chat-panel">
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-avatar"><AssistantIcon size={18} /></div>
              <div>
                <strong>VivaMate AI Assistant</strong>
                <span>
                  <i className={aiStatus !== "ready" ? "assistant-status-dot-offline" : ""} />
                  {aiStatus === "checking" ? "Checking Groq connection" : aiStatus === "ready" ? "Connected to configured Groq model" : aiStatus === "missing-key" ? "Add GROQ_API_KEY to enable AI" : "Could not reach the VivaMate backend"}
                </span>
              </div>
            </div>

            <span className="chat-header-label">
              Learning Mode
            </span>
          </div>

            {aiStatus === "missing-key" && (
              <div className="assistant-config-note" role="status">
                <strong>Finish AI setup</strong>
                <span>Add your private Groq key to <code>backend/.env</code>, then restart the backend.</span>
                <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Get a Groq API key <ArrowRightIcon size={12} /></a>
              </div>
            )}
            {aiStatus === "offline" && (
              <div className="assistant-config-note" role="status">
                <strong>VivaMate backend is unavailable</strong>
                <span>Start the backend and make sure MongoDB connects. AI requests need both services.</span>
              </div>
            )}

          <div className="chat-messages">
            <div className="chat-date-divider">
              <span>Today</span>
            </div>

            {messages.map((message) => (
              <div
                className={`chat-message-row ${
                  message.sender === "user" ? "user-message-row" : ""
                }`}
                key={message.id}
              >
                {message.sender === "ai" && (
                  <div className="chat-message-avatar"><AssistantIcon size={15} /></div>
                )}

                <div
                  className={`chat-message ${
                    message.sender === "user"
                      ? "user-message"
                      : "ai-message"
                  }`}
                >
                  {message.sender === "ai" ? <MarkdownMessage>{message.text}</MarkdownMessage> : <p className="chat-plain-text">{message.text}</p>}
                  {message.retryText && (
                    <button className="text-button assistant-retry-button" type="button" onClick={() => sendMessage(null, message.retryText)} disabled={isTyping}>
                      Retry response
                    </button>
                  )}
                  <span>{message.time}</span>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="chat-message-row">
                <div className="chat-message-avatar"><AssistantIcon size={15} /></div>
                <div className="chat-message ai-message typing-message">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input-area" onSubmit={sendMessage}>
            <div className="chat-input-wrapper">
              <textarea
                rows={1}
                placeholder="Ask anything… (Enter to send, Shift+Enter for a new line)"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage(event);
                  }
                }}
              />

              <button
                type="submit"
                className="chat-send-button"
                disabled={!input.trim() || isTyping}
              >
                <ArrowRightIcon size={15} />
              </button>
            </div>

            <p>
              VivaMate AI can make mistakes. Verify important
              academic information.
            </p>
          </form>
        </div>
      </section>
    </div>
  );
}

export default Assistant;
