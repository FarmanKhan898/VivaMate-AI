import { useEffect, useRef, useState } from "react";
import { readStoredJSON } from "../utils/session";
import { api } from "../api";

const initialMessages = [
  {
    id: 1,
    sender: "ai",
    text: "Hello! I’m VivaMate AI. How can I help you with your studies today?",
    time: "Now",
  },
];

function Assistant() {
  const [messages, setMessages] = useState(() => {
    return readStoredJSON("vivaMateChatMessages", initialMessages);
  });

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(
      "vivaMateChatMessages",
      JSON.stringify(messages)
    );

    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const cleanInput = input.trim();
    if (!cleanInput || isTyping) return;

    const userMessage = {
      id: Date.now(),
      sender: "user",
      text: cleanInput,
      time: "Now",
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setIsTyping(true);

    try {
      const response = await api.chat(
        nextMessages
          .filter((message) => message.sender === "user" || message.sender === "ai")
          .slice(-12)
          .map((message) => ({
            role: message.sender === "ai" ? "assistant" : "user",
            content: message.text,
          }))
      );
      const aiMessage = {
        id: Date.now() + 1,
        sender: "ai",
        text: response.answer,
        time: "Now",
      };
      setMessages((previous) => [...previous, aiMessage]);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        sender: "ai",
        text: error.message || "I could not reach the AI service. Please try again.",
        time: "Now",
      };
      setMessages((previous) => [...previous, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const clearChat = () => {
    const shouldClear = window.confirm(
      "Clear the complete conversation?"
    );

    if (!shouldClear) return;

    setMessages(initialMessages);
    localStorage.removeItem("vivaMateChatMessages");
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

        <div className="assistant-status">
          <span />
          AI Assistant Online
        </div>
      </section>

      <section className="assistant-layout">
        <aside className="assistant-sidebar">
          <div className="assistant-profile-card">
            <div className="assistant-large-icon">✦</div>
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
                <span>✦</span>
                {question}
              </button>
            ))}
          </div>

          <button className="clear-chat-button" onClick={clearChat}>
            <span>⌫</span>
            Clear conversation
          </button>
        </aside>

        <div className="chat-panel">
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-avatar">✦</div>
              <div>
                <strong>VivaMate AI Assistant</strong>
                <span>
                  <i /> Ready to help
                </span>
              </div>
            </div>

            <span className="chat-header-label">
              Learning Mode
            </span>
          </div>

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
                  <div className="chat-message-avatar">✦</div>
                )}

                <div
                  className={`chat-message ${
                    message.sender === "user"
                      ? "user-message"
                      : "ai-message"
                  }`}
                >
                  <p>{message.text}</p>
                  <span>{message.time}</span>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="chat-message-row">
                <div className="chat-message-avatar">✦</div>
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
              <input
                type="text"
                placeholder="Ask anything about your studies..."
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />

              <button
                type="submit"
                className="chat-send-button"
                disabled={!input.trim() || isTyping}
              >
                ↑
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
