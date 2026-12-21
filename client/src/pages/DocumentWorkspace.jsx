import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { DownloadIcon, FileIcon } from "../components/Icons";
import { getDocument } from "../services/documentService";
import { askDocumentQuestion } from "../services/studyService";
import { useAuth } from "../hooks/useAuth";

function DocumentWorkspace() {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [documentItem, setDocumentItem] = useState(null);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [questionError, setQuestionError] = useState("");

  useEffect(() => {
    let active = true;
    getDocument(documentId, user?.id)
      .then((entry) => {
        if (!active) return;
        if (!entry) setError("This document could not be found in your library.");
        else setDocumentItem(entry);
      })
      .catch((loadError) => active && setError(loadError.message || "We couldn’t load this document."));
    return () => { active = false; };
  }, [documentId, user?.id]);

  const previewUrl = useMemo(() => documentItem?.fileBlob instanceof Blob && documentItem.type === "PDF"
    ? URL.createObjectURL(documentItem.fileBlob)
    : "", [documentItem]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const submitQuestion = async (event) => {
    event.preventDefault();
    setQuestionError(""); setAnswer("");
    if ((documentItem?.extractedText || "").length < 30) {
      setQuestionError("This document does not have enough extracted text for grounded questions.");
      return;
    }
    setAsking(true);
    try {
      const result = await askDocumentQuestion({
        documentName: documentItem.title || documentItem.name,
        question,
        extractedText: documentItem.extractedText,
      });
      setAnswer(result);
    } catch (askError) { setQuestionError(askError.message || "The document question could not be answered."); }
    finally { setAsking(false); }
  };

  const handleDownload = () => {
    if (!(documentItem?.fileBlob instanceof Blob)) return;
    const url = URL.createObjectURL(documentItem.fileBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = documentItem.name || documentItem.title || "document";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!documentItem && !error) return <div className="route-loading"><div className="route-loading-inner"><div className="route-spinner" /><span>Loading document workspace...</span></div></div>;

  const text = documentItem?.extractedText || "";
  return (
    <div className="inner-page document-workspace-page">
      {error && !documentItem ? <div className="documents-empty-state"><h3>Unable to open document</h3><p>{error}</p><button className="documents-secondary-button" onClick={() => navigate("/documents")}>Return to documents</button></div> : <>
        <section className="document-workspace-header">
          <div><span className="page-eyebrow">DOC WORKSPACE</span><h2>{documentItem?.title || documentItem?.name || "Document workspace"}</h2><p>{documentItem?.subject || "Study document"}</p></div>
          <div className="document-workspace-actions"><button type="button" className="secondary-button" onClick={handleDownload} disabled={!documentItem?.fileBlob}><DownloadIcon size={14} /> Download</button><button type="button" className="primary-button" onClick={() => navigate("/documents")}>Back to library</button></div>
        </section>
        {error && <p role="alert" className="form-error">{error}</p>}
        <section className="document-workspace-grid">
          <aside className="workspace-side-panel">
            <div className="workspace-panel-block"><span className="panel-eyebrow">DOCUMENT</span><h3>{documentItem?.title || documentItem?.name}</h3></div>
            <div className="workspace-info-list"><div><span>Subject</span><strong>{documentItem?.subject || "—"}</strong></div><div><span>Type</span><strong>{documentItem?.type || "—"}</strong></div><div><span>Size</span><strong>{documentItem?.size || "—"}</strong></div><div><span>Uploaded</span><strong>{documentItem?.createdAt ? new Date(documentItem.createdAt).toLocaleDateString() : documentItem?.uploadedAt || "—"}</strong></div><div><span>Text</span><strong>{text ? `${text.length.toLocaleString()} characters` : "Unavailable"}</strong></div></div>
            <div className="document-ai-actions">
              <button className="primary-button full-width" type="button" onClick={() => navigate(`/study-studio?documentId=${encodeURIComponent(documentId)}`)} disabled={!text}>Open in AI Study Studio</button>
              <button className="secondary-button full-width" type="button" onClick={() => navigate(`/flashcards?documentId=${encodeURIComponent(documentId)}`)} disabled={!text}>Open in My Flashcards</button>
            </div>
            {!text && <p role="status">No extracted text is saved for this document. Re-upload a readable text-based file to use AI tools.</p>}
          </aside>
          <main className="workspace-preview-panel">
            <div className="workspace-preview-header"><div className="preview-status-badge">{text ? "Text extracted" : "No extracted text"}</div><div className="workspace-preview-meta"><span>{documentItem?.title || documentItem?.name}</span></div></div>
            {documentItem?.type === "PDF" && previewUrl ? <iframe title={documentItem.title || documentItem.name} src={previewUrl} className="document-preview-frame" /> : text ? <pre className="document-preview-text">{text.slice(0, 12000)}{text.length > 12000 ? "\n\n[Preview limited to the first 12,000 characters.]" : ""}</pre> : <div className="preview-unavailable"><div className="documents-empty-icon"><FileIcon size={18} /></div><h3>Preview unavailable</h3><p>Extracted text is required for a useful preview and document-grounded answers.</p></div>}
          </main>
          <aside className="workspace-tools-panel">
            <form onSubmit={submitQuestion} className="workspace-document-question"><h3>Ask this document</h3><label htmlFor="document-question">Your question</label><textarea id="document-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={2000} required placeholder="Ask about a concept in this document…" /><button type="submit" className="primary-button" disabled={asking || !text}>{asking ? "Checking document…" : "Ask from document"}</button>{questionError && <p role="alert" className="form-error">{questionError}</p>}{answer && <div className="document-answer"><strong>Answer from the extracted text</strong><p>{answer}</p></div>}</form>
          </aside>
        </section>
      </>}
    </div>
  );
}

export default DocumentWorkspace;
