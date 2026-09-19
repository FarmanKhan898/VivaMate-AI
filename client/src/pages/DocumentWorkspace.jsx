import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { DownloadIcon, FileIcon, SparkIcon } from "../components/Icons";
import { getDocument } from "../services/documentService";

const defaultWorkspace = {
  title: "",
  subject: "",
  type: "",
  size: "",
  createdAt: "",
  status: "Ready",
  fileBlob: null,
};

function DocumentWorkspace() {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const [documentItem, setDocumentItem] = useState(defaultWorkspace);
  const [activeTab, setActiveTab] = useState("summary");
  const [previewText, setPreviewText] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadDocument = async () => {
      try {
        const documentEntry = await getDocument(documentId);
        if (!documentEntry || !isMounted) return;

        setDocumentItem(documentEntry);

        if (documentEntry.fileBlob && typeof documentEntry.fileBlob === "string") {
          if (documentEntry.type === "PDF") {
            setPreviewUrl(documentEntry.fileBlob);
          } else if (documentEntry.type === "TXT") {
            const text = await fetch(documentEntry.fileBlob).then((response) => response.text());
            setPreviewText(text);
          }
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || "We couldn’t load this document.");
        }
      }
    };

    if (documentId) {
      loadDocument();
    }

    return () => {
      isMounted = false;
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [documentId, previewUrl]);

  const tabs = useMemo(() => [
    { key: "summary", label: "Summary" },
    { key: "keyPoints", label: "Key Points" },
    { key: "topics", label: "Topics" },
    { key: "mcqs", label: "MCQs" },
    { key: "viva", label: "Viva" },
    { key: "flashcards", label: "Flashcards" },
  ], []);

  const generatedContent = {
    summary: `This workspace is prepared for ${documentItem.subject || "your selected subject"}. Review the uploaded material, identify the core ideas, and use the AI prompts to convert it into revision notes, discussion points, and practice material.`,
    keyPoints: [
      "Identify the topic’s central concept and its practical application.",
      "Break the document into manageable sections and review the highest-value ideas first.",
      "Connect definitions with examples to improve viva confidence.",
    ],
    topics: [
      "Core concept",
      "Supporting examples",
      "Comparisons and contrasts",
      "Application and revision",
    ],
    mcqs: [
      { question: "Which approach best supports revision from this document?", options: ["Summarize, recall, and explain in simple terms", "Skip examples", "Reread blindly", "Ignore weak topics"], answer: "Summarize, recall, and explain in simple terms" },
      { question: "Why is active recall valuable for viva preparation?", options: ["It strengthens explainability and memory retention", "It reduces learning", "It adds no value", "It only works for notes"], answer: "It strengthens explainability and memory retention" },
    ],
    viva: [
      "Explain the main idea of this document in your own words.",
      "Which section should be revised first and why?",
      "How would you connect this content to a real-world example?",
    ],
    flashcards: [
      { front: "Main concept", back: "Explain the idea using one key definition and one example." },
      { front: "Weak area", back: "Identify the least secure topic and plan revision around it." },
    ],
  };

  const handleDownload = () => {
    if (!documentItem.fileBlob) return;

    const link = document.createElement("a");
    link.href = documentItem.fileBlob;
    link.download = documentItem.originalName || documentItem.title || "document";
    link.click();
  };

  if (!documentItem.title && !error) {
    return <div className="route-loading"><div className="route-loading-inner"><div className="route-spinner" /><span>Loading document workspace...</span></div></div>;
  }

  return (
    <div className="inner-page document-workspace-page">
      <section className="document-workspace-header">
        <div>
          <span className="page-eyebrow">DOC WORKSPACE</span>
          <h2>{documentItem.title || "Document workspace"}</h2>
          <p>{documentItem.subject || "Study document"}</p>
        </div>

        <div className="document-workspace-actions">
          <button type="button" className="secondary-button" onClick={handleDownload}>
            <DownloadIcon size={14} /> Download
          </button>
          <button type="button" className="primary-button" onClick={() => navigate("/documents")}>
            Back to library
          </button>
        </div>
      </section>

      {error ? (
        <div className="documents-empty-state">
          <div className="documents-empty-icon">!</div>
          <h3>Unable to open document</h3>
          <p>{error}</p>
          <button className="documents-secondary-button" onClick={() => navigate("/documents")}>Return to documents</button>
        </div>
      ) : (
        <section className="document-workspace-grid">
          <aside className="workspace-side-panel">
            <div className="workspace-panel-block">
              <span className="panel-eyebrow">DOCUMENT</span>
              <h3>{documentItem.title}</h3>
            </div>

            <div className="workspace-info-list">
              <div><span>Subject</span><strong>{documentItem.subject}</strong></div>
              <div><span>Type</span><strong>{documentItem.type}</strong></div>
              <div><span>Size</span><strong>{documentItem.size}</strong></div>
              <div><span>Uploaded</span><strong>{new Date(documentItem.createdAt || Date.now()).toLocaleDateString()}</strong></div>
              <div><span>Status</span><strong>{documentItem.status || "Ready"}</strong></div>
            </div>

            <button className="primary-button full-width" type="button" onClick={() => setActiveTab("summary")}>
              <SparkIcon size={14} /> Generate study summary
            </button>
          </aside>

          <main className="workspace-preview-panel">
            <div className="workspace-preview-header">
              <div className="preview-status-badge">{documentItem.status || "Ready"}</div>
              <div className="workspace-preview-meta">
                <span>{documentItem.title}</span>
              </div>
            </div>

            {previewUrl ? (
              <iframe title={documentItem.title} src={previewUrl} className="document-preview-frame" />
            ) : previewText ? (
              <pre className="document-preview-text">{previewText}</pre>
            ) : (
              <div className="preview-unavailable">
                <div className="documents-empty-icon"><FileIcon size={18} /></div>
                <h3>Preview unavailable</h3>
                <p>This document file cannot be previewed in-browser, but it remains available for download.</p>
              </div>
            )}
          </main>

          <aside className="workspace-tools-panel">
            <div className="workspace-tabs" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={activeTab === tab.key ? "active" : ""}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="workspace-tab-content">
              {activeTab === "summary" && <div><h4>Summary</h4><p>{generatedContent.summary}</p></div>}
              {activeTab === "keyPoints" && <ul>{generatedContent.keyPoints.map((point) => <li key={point}>{point}</li>)}</ul>}
              {activeTab === "topics" && <ul>{generatedContent.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>}
              {activeTab === "mcqs" && <div className="workspace-qa-list">{generatedContent.mcqs.map((item, index) => <div key={item.question}><strong>{index + 1}. {item.question}</strong><ul>{item.options.map((option) => <li key={option}>{option}</li>)}</ul><span className="answer-pill">Answer: {item.answer}</span></div>)}</div>}
              {activeTab === "viva" && <ul>{generatedContent.viva.map((question) => <li key={question}>{question}</li>)}</ul>}
              {activeTab === "flashcards" && <div className="workspace-flashcards">{generatedContent.flashcards.map((card) => <div key={card.front} className="workspace-flashcard"><span>Front</span><strong>{card.front}</strong><span>Back</span><p>{card.back}</p></div>)}</div>}
            </div>
          </aside>
        </section>
      )}
    </div>
  );
}

export default DocumentWorkspace;
