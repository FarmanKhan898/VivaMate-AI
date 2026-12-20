import { useEffect, useMemo, useRef, useState } from "react";
import FormattedText from "../components/FormattedText";
import { api } from "../api";

const DEFAULT_GENERATED_SET = {
  summary: "",
  keyPoints: [],
  mcqs: [],
};

function Documents() {
  const studyFileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [documentLoadError, setDocumentLoadError] = useState("");
  const [documentLoadFailed, setDocumentLoadFailed] = useState(false);
  const [documentReloadKey, setDocumentReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [studyNotes, setStudyNotes] = useState("");
  const [studyFileText, setStudyFileText] = useState("");
  const [studyFile, setStudyFile] = useState(null);
  const [studyDocumentId, setStudyDocumentId] = useState(null);
  const [isReadingPdf, setIsReadingPdf] = useState(false);
  const [activeTab, setActiveTab] = useState("summary");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generatedStudy, setGeneratedStudy] = useState(DEFAULT_GENERATED_SET);

  useEffect(() => {
    let active = true;
    api.getDocuments()
      .then(({ documents: savedDocuments = [] }) => {
        if (active) {
          setDocuments(Array.isArray(savedDocuments) ? savedDocuments : []);
          setDocumentLoadFailed(false);
        }
      })
      .catch((loadError) => {
        if (active) {
          setDocuments([]);
          setDocumentLoadError(loadError.message || "Could not load documents.");
          setDocumentLoadFailed(true);
        }
      })
      .finally(() => {
        if (active) setIsLoadingDocuments(false);
      });
    return () => { active = false; };
  }, [documentReloadKey]);

  const filteredDocuments = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();
    return documents.filter((document) => document.name.toLowerCase().includes(searchTerm));
  }, [documents, search]);

  const readyDocuments = documents.filter(
    (document) => document.status === "Ready"
  ).length;

  const handleDelete = async (id) => {
    const documentToDelete = documents.find(
      (document) => document.id === id
    );

    if (!documentToDelete) return;

    const confirmed = window.confirm(
      `Delete "${documentToDelete.name}"?`
    );

    if (!confirmed) return;

    try {
      await api.deleteDocument(id);
      setDocuments((current) => current.filter((document) => document.id !== id));
    } catch (deleteError) {
      setDocumentLoadError(deleteError.message || "Could not delete the document.");
    }
  };

  const handleOpenDocument = (document) => {
    setSelectedDocument(document);
  };

  const handleUseDocumentForStudy = async (document) => {
    try {
      const file = await api.getDocumentFile(document.id, document.name);
      setStudyNotes("");
      setStudyFileText("");
      setGenerationError("");
      await handleStudyFileChange({ target: { files: [file] } }, { savedDocumentId: document.id });
      setSelectedDocument(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (loadError) {
      setDocumentLoadError(loadError.message || "Could not open the saved document.");
    }
  };

  const handleStudyFileChange = async (event, { savedDocumentId = null } = {}) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setStudyDocumentId(savedDocumentId);

    const allowedExtensions = [".pdf"];
    const fileName = file.name.toLowerCase();
    const isValidType = allowedExtensions.some((extension) =>
      fileName.endsWith(extension)
    );

    if (!isValidType) {
      setGenerationError("Choose a PDF file under 10 MB.");
      setStudyFile(null);
      setStudyDocumentId(null);
      setStudyFileText("");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setGenerationError("File size must be less than 10 MB.");
      setStudyFile(null);
      setStudyDocumentId(null);
      setStudyFileText("");
      return;
    }
    setStudyFile(file);
    setStudyFileText("");
    setGenerationError("");
    setIsReadingPdf(true);
    try {
      let extractedText = "";
      if (fileName.endsWith(".pdf")) {
        const pdfjsLib = await import("pdfjs-dist");
        const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
        const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
        const pages = [];
        let ocrWorker;
        let ocrPages = 0;
        try {
          for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 30); pageNumber += 1) {
            const page = await pdf.getPage(pageNumber);
            const textContent = await page.getTextContent();
            let pageText = textContent.items.map((item) => item.str || "").join(" ").trim();
            if (!pageText && ocrPages < 3) {
              if (!ocrWorker) {
                const { createWorker } = await import("tesseract.js");
                ocrWorker = await createWorker("eng");
              }
              const viewport = page.getViewport({ scale: 1.35 });
              const canvas = document.createElement("canvas");
              canvas.width = Math.ceil(viewport.width);
              canvas.height = Math.ceil(viewport.height);
              const context = canvas.getContext("2d");
              if (!context) throw new Error("Could not prepare a scanned page for text recognition.");
              await page.render({ canvasContext: context, viewport }).promise;
              const { data } = await ocrWorker.recognize(canvas);
              pageText = data.text.trim();
              ocrPages += 1;
              canvas.width = 0;
              canvas.height = 0;
            }
            pages.push(pageText);
          }
        } finally {
          if (ocrWorker) await ocrWorker.terminate();
        }
        extractedText = pages.join("\n");
      }
      if (!extractedText.trim()) throw new Error("No readable text was found. Try a clearer PDF scan or paste the text directly.");
      setStudyFileText(extractedText.slice(0, 20000));
    } catch (error) {
      setStudyFile(null);
      setStudyFileText("");
      setGenerationError(error.message || "Could not read this PDF. Try a text-based PDF or paste the notes directly.");
    } finally { setIsReadingPdf(false); }
  };

  const handleGenerateStudyMaterial = async (event) => {
    event.preventDefault();
    const sourceText = [studyFileText.trim(), studyNotes.trim()].filter(Boolean).join("\n\n").slice(0, 20000);
    if (!sourceText) {
      setGenerationError("Upload a PDF or paste study notes before generating.");
      return;
    }

    setGenerationError("");
    setGeneratedStudy(DEFAULT_GENERATED_SET);
    setIsGenerating(true);

    try {
      if (studyFile && !studyDocumentId) {
        const fileTitle = studyFile.name.replace(/\.[^.]+$/, "").trim() || "Study document";
        const { document } = await api.uploadDocument(studyFile, { title: fileTitle });
        setStudyDocumentId(document.id);
        setDocuments((current) => [document, ...current.filter((item) => item.id !== document.id)]);
        setDocumentLoadError("");
        setDocumentLoadFailed(false);
      }
      const { material } = await api.generateStudyMaterial({ sourceText });
      setGeneratedStudy(material);
      setActiveTab("summary");
    } catch (error) {
      setGenerationError(error.message);
    } finally { setIsGenerating(false); }
  };

  const resetStudyWorkspace = () => {
    setStudyNotes("");
    setStudyFileText("");
    setStudyFile(null);
    setStudyDocumentId(null);
    setGenerationError("");
    setGeneratedStudy(DEFAULT_GENERATED_SET);
    setActiveTab("summary");

    if (studyFileInputRef.current) {
      studyFileInputRef.current.value = "";
    }
  };

  return (
    <div className="documents-page">
      <section className="documents-page-header">
        <div>
          <span className="documents-eyebrow">
            YOUR STUDY LIBRARY
          </span>

          <h1>My Documents</h1>

          <p>Upload a PDF or paste your notes to create a summary, key points, and multiple-choice questions.</p>
        </div>

      </section>

      <section className="documents-hero">
        <div className="documents-hero-content">
          <div className="documents-hero-badge">
            ✦ AI STUDY WORKSPACE
          </div>

          <h2>
            Your notes.
            <br />
            Your knowledge.
            <br />
            Your preparation.
          </h2>

          <p>Upload a PDF or paste your notes to create a summary, key points, and multiple-choice questions.</p>
        </div>

        <div className="documents-hero-art">
          <div className="documents-orbit documents-orbit-one" />
          <div className="documents-orbit documents-orbit-two" />
          <div className="documents-sparkle">✦</div>
          <div className="documents-star">✧</div>
        </div>
      </section>

      <section className="documents-stats-grid">
        <div className="documents-stat-card">
          <div className="documents-stat-icon purple">
            ▤
          </div>

          <div>
            <span>Total Documents</span>
            <strong>{isLoadingDocuments ? "—" : documents.length}</strong>
          </div>
        </div>

        <div className="documents-stat-card">
          <div className="documents-stat-icon blue">
            ✦
          </div>

          <div>
            <span>Ready for Learning</span>
            <strong>{isLoadingDocuments ? "—" : readyDocuments}</strong>
          </div>
        </div>

        <div className="documents-stat-card">
          <div className="documents-stat-icon green">
            ✓
          </div>

          <div>
            <span>PDF Documents</span>
            <strong>{isLoadingDocuments ? "—" : documents.filter((item) => item.type?.toUpperCase() === "PDF").length}</strong>
          </div>
        </div>
      </section>

      <section className="study-workspace-panel">
        <div className="study-workspace-header">
          <div>
            <span className="documents-eyebrow">AI STUDY TOOL</span>
            <h2>Generate Study Material</h2>
            <p role="note">Upload a PDF, paste study notes, or provide both. At least one source is required. PDF text is prepared in your browser; scanned PDFs use English OCR on up to three pages. Uploaded PDFs are saved in Shared Documents.</p>
          </div>
        </div>

        <div className="study-workspace-grid">
          <form className="study-form" onSubmit={handleGenerateStudyMaterial}>
            <div className="documents-form-field">
              <label htmlFor="study-notes">Paste study notes (optional if you upload a PDF)</label>
              <textarea
                id="study-notes"
                rows="7"
                placeholder="Paste lecture notes, textbook excerpts, or assignment material here..."
                value={studyNotes}
                onChange={(event) => setStudyNotes(event.target.value)}
                maxLength={20000}
              />
              <small className="study-character-count">{studyNotes.length.toLocaleString()} / 20,000 characters</small>
            </div>

            <div className="study-upload-row">
              <button
                type="button"
                className="documents-secondary-button"
                onClick={() => studyFileInputRef.current?.click()}
                disabled={isReadingPdf || isGenerating}
              >
                {isReadingPdf ? "Reading PDF…" : studyFile ? "Change PDF" : "Upload PDF (optional if you paste notes)"}
              </button>
              <input
                ref={studyFileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleStudyFileChange}
                disabled={isReadingPdf || isGenerating}
                hidden
              />
              {studyFile && <span className="study-file-name">{studyFile.name}{studyDocumentId ? " · saved in Shared Documents" : " · will be saved when you generate"}</span>}
            </div>

            {generationError && (
              <div className="documents-form-error">
                <span>!</span>
                {generationError}
              </div>
            )}

            <div className="documents-modal-actions">
              <button
                type="button"
                className="documents-cancel-button"
                onClick={resetStudyWorkspace}
                disabled={isGenerating || isReadingPdf}
              >
                Clear
              </button>

              <button
                type="submit"
                className="documents-primary-button"
                disabled={isGenerating || isReadingPdf}
              >
                {isReadingPdf ? "Reading PDF…" : isGenerating ? "Generating..." : "Generate Study Material"}
              </button>
            </div>
          </form>

          <div className="study-output-panel">
            <div className="study-tabs" role="tablist" aria-label="Study material tabs">
              {[
                { key: "summary", label: "Summary" },
                { key: "keyPoints", label: "Key Points" },
                { key: "mcqs", label: "MCQs" },
              ].map((tab) => (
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

            {isGenerating ? (
              <div className="study-loading-state">
                <div className="study-spinner" />
                <p>Preparing your AI study material...</p>
              </div>
            ) : generatedStudy.summary ? (
              <div className="study-output-body">
                {activeTab === "summary" && (
                  <div>
                    <h3>Study Summary</h3>
                    <FormattedText text={generatedStudy.summary} />
                  </div>
                )}

                {activeTab === "keyPoints" && (
                  <div>
                    <h3>Key Points</h3>
                    {generatedStudy.keyPoints?.length ? <ul>
                      {generatedStudy.keyPoints.map((point) => (
                        <li key={point}><FormattedText text={point} /></li>
                      ))}
                    </ul> : <p>No key points were returned. Generate the study pack again.</p>}
                  </div>
                )}

                {activeTab === "mcqs" && (
                  <div>
                    <h3>MCQs</h3>
                    {generatedStudy.mcqs?.length ? <div className="study-quiz-list">
                      {generatedStudy.mcqs.map((item, index) => (
                        <div className="study-quiz-item" key={`${item.question}-${index}`}>
                          <div className="study-quiz-question"><span>{index + 1}.</span> <FormattedText text={item.question} /></div>
                          <ul>
                            {item.options?.map((option, optionIndex) => (
                              <li key={`${option}-${optionIndex}`}><FormattedText text={option} /></li>
                            ))}
                          </ul>
                          <div className="study-answer">Answer: <FormattedText text={item.answer} /></div>
                        </div>
                      ))}
                    </div> : <p>No multiple-choice questions were returned. Generate the study pack again.</p>}
                  </div>
                )}

              </div>
            ) : (
              <div className="study-empty-state">
                <div className="documents-empty-icon">✦</div>
                <h3>No AI output yet</h3>
                <p>
                  Upload a PDF or paste notes, then generate a summary, key points, and MCQs.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="documents-toolbar">
        <div className="documents-search-box">
          <span>⌕</span>

          <input
            type="search"
            placeholder="Search documents..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

      </section>

      <section className="documents-list-section">
        <div className="documents-section-heading">
          <div>
            <span className="documents-eyebrow">
              YOUR MATERIAL
            </span>

            <h2>Shared Documents</h2>
          </div>

          <span className="documents-count">
            {filteredDocuments.length}{" "}
            {filteredDocuments.length === 1
              ? "document"
              : "documents"}
          </span>
        </div>

        {documentLoadError && !documentLoadFailed && <div className="documents-form-error" role="alert">{documentLoadError}</div>}
        {isLoadingDocuments ? (
          <div className="documents-empty-state"><p>Loading your documents...</p></div>
        ) : documentLoadFailed ? (
          <div className="documents-empty-state" role="alert">
            <div className="documents-empty-icon">⚠</div>
            <h3>Could not load your documents</h3>
            <p>{documentLoadError}</p>
            <button className="documents-secondary-button" onClick={() => { setDocumentLoadError(""); setDocumentLoadFailed(false); setIsLoadingDocuments(true); setDocumentReloadKey((key) => key + 1); }}>Try Again</button>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="documents-empty-state">
            <div className="documents-empty-icon">📄</div>

            <h3>No documents found</h3>

            <p>Uploaded PDFs will be listed here for your account.</p>
          </div>
        ) : (
          <div className="documents-grid">
            {filteredDocuments.map((document) => (
              <article
                className="document-card"
                key={document.id}
              >
                <div className="document-card-top">
                  <div
                    className={`document-file-icon ${document.type.toLowerCase()}`}
                  >
                    {document.type}
                  </div>

                  <button
                    className="document-delete-button"
                    onClick={() =>
                      handleDelete(document.id)
                    }
                    aria-label={`Delete ${document.name}`}
                    title="Delete document"
                  >
                    ⋮
                  </button>
                </div>

                <div className="document-card-body">
                  <h3 title={document.name}>
                    {document.name}
                  </h3>

                  <p className="document-subject">{document.type} file</p>

                  <div className="document-meta">
                    <span>{document.size}</span>
                    <span>•</span>
                    <span>{document.uploadedAt}</span>
                  </div>
                </div>

                <div className="document-card-footer">
                  <span className="document-status">
                    <span className="document-status-dot" />
                    {document.status}
                  </span>

                  <button
                    className="document-open-button"
                    onClick={() =>
                      handleOpenDocument(document)
                    }
                  >
                    Details →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedDocument && (
        <div
          className="documents-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedDocument(null);
          }}
        >
          <div className="documents-modal" role="dialog" aria-modal="true" aria-labelledby="document-details-title">
            <div className="documents-modal-header">
              <div>
                <span className="documents-eyebrow">DOCUMENT DETAILS</span>
                <h2 id="document-details-title">{selectedDocument.name}</h2>
                <p>This uploaded PDF is saved in your Shared Documents.</p>
              </div>
              <button className="documents-modal-close" onClick={() => setSelectedDocument(null)} aria-label="Close document details">×</button>
            </div>
            <div className="documents-meta">
              <span>Type: {selectedDocument.type}</span>
              <span>Size: {selectedDocument.size}</span>
              <span>Added: {selectedDocument.uploadedAt}</span>
            </div>
            <div className="documents-modal-actions">
              <button className="documents-secondary-button" onClick={() => api.downloadDocument(selectedDocument.id, selectedDocument.name).catch((downloadError) => setDocumentLoadError(downloadError.message))}>Download Original</button>
              <button className="documents-primary-button" onClick={() => handleUseDocumentForStudy(selectedDocument)} disabled={selectedDocument.type?.toUpperCase() !== "PDF"}>Prepare from this PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Documents;
