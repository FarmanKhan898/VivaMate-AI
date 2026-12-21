import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { deleteDocument as removeDocument, getDocuments, saveDocument } from "../services/documentService";

import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
  FileIcon,
  PlusIcon,
  SearchIcon,
  SparkIcon,
} from "../components/Icons";
import { deleteFlashcardDeck, generateFlashcards, generatePracticeSet, generateStudyMaterial, getFlashcardDecks, getSubjects, saveFlashcardDeck, saveQuizSet, updateFlashcardDeck } from "../services/studyService";
import { extractDocumentText } from "../services/documentText";

const STORAGE_KEY = "vivaMateDocuments";

const DEFAULT_GENERATED_SET = {
  summary: "",
  keyPoints: [],
  flashcards: [],
  mcqs: [],
  vivaQuestions: [],
};

const readStoredDocuments = (storageKey) => {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error("Error loading documents:", error);
    return [];
  }
};

function Documents({ mode = "library" }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const storageKey = `${STORAGE_KEY}:${user?.id || "guest"}`;
  const preferencesKey = `vivaMatePreferences:${user?.id || "guest"}`;
  const fileInputRef = useRef(null);
  const studyFileInputRef = useRef(null);

  const [documents, setDocuments] = useState(() => readStoredDocuments(storageKey));

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const [studySubject, setStudySubject] = useState("");
  const [studyTopic, setStudyTopic] = useState("");
  const [studyContent, setStudyContent] = useState("");
  const [studyFile, setStudyFile] = useState(null);
  const [selectedStudioDocumentId, setSelectedStudioDocumentId] = useState(() => searchParams.get("documentId") || "");
  const [isProcessingDocument, setIsProcessingDocument] = useState(false);
  const [studioSummary, setStudioSummary] = useState("");
  const [studioQuizSet, setStudioQuizSet] = useState(null);
  const [studioNotice, setStudioNotice] = useState("");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [language, setLanguage] = useState(() => {
    try { return JSON.parse(localStorage.getItem(preferencesKey) || "{}").language || "English"; }
    catch { return "English"; }
  });
  const [activeTab, setActiveTab] = useState("summary");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generatedStudy, setGeneratedStudy] = useState(DEFAULT_GENERATED_SET);
  const [savedDecks, setSavedDecks] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [selectedDeckId, setSelectedDeckId] = useState(null);
  const [flippedCard, setFlippedCard] = useState(null);
  const [deckError, setDeckError] = useState("");
  const [isSavingDeck, setIsSavingDeck] = useState(false);
  const [editingCard, setEditingCard] = useState(null);
  const [cardDraft, setCardDraft] = useState({ front: "", back: "" });
  const [manualCard, setManualCard] = useState({ front: "", back: "" });

  useEffect(() => {
    let active = true;
    if (!user?.id) return undefined;
    getDocuments(user.id).then((entries) => {
      if (!active) return;
      setDocuments(entries);
      setSelectedStudioDocumentId((current) => entries.some((entry) => entry.id === current) ? current : entries[0]?.id || "");
      if (mode === "flashcards") {
        const requestedDocument = entries.find((entry) => entry.id === searchParams.get("documentId")) || entries[0];
        if (requestedDocument) {
          setStudySubject(requestedDocument.subject || "Document study");
          setStudyTopic(requestedDocument.title || requestedDocument.name.replace(/\.[^.]+$/, ""));
          setStudyContent(requestedDocument.extractedText || "");
        }
      }
    }).catch((loadError) => {
      if (active) setError(loadError.message || "Saved documents could not be loaded.");
    });
    return () => { active = false; };
  }, [user?.id, mode, searchParams]);

  useEffect(() => {
    let active = true;
    getFlashcardDecks()
      .then((decks) => active && setSavedDecks(decks))
      .catch((loadError) => active && setDeckError(loadError.message));
    getSubjects()
      .then((subjects) => active && setAvailableSubjects(subjects))
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const saveDocuments = (updatedDocuments) => {
    setDocuments(updatedDocuments);

    localStorage.setItem(
      storageKey,
      JSON.stringify(updatedDocuments.map(({ id, name, subject, type, size, status, uploadedAt, mimeType }) => ({ id, name, subject, type, size, status, uploadedAt, mimeType })))
    );
  };

  const subjectOptions = useMemo(() => {
    const uniqueSubjects = documents
      .map((document) => document.subject)
      .filter(Boolean);

    return [...new Set([...availableSubjects.map((item) => item.name), ...uniqueSubjects])];
  }, [documents, availableSubjects]);

  const subjects = useMemo(() => {
    const uniqueSubjects = documents
      .map((document) => document.subject)
      .filter(Boolean);

    return ["All", ...new Set(uniqueSubjects)];
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();

    return documents.filter((document) => {
      const matchesSearch =
        document.name.toLowerCase().includes(searchTerm) ||
        document.subject.toLowerCase().includes(searchTerm);

      const matchesSubject =
        subjectFilter === "All" ||
        document.subject === subjectFilter;

      return matchesSearch && matchesSubject;
    });
  }, [documents, search, subjectFilter]);

  const readyDocuments = documents.filter(
    (document) => document.status === "Ready"
  ).length;
  const totalFlashcards = savedDecks.reduce((total, deck) => total + deck.cards.length, 0);
  const reviewedFlashcards = savedDecks.reduce((total, deck) => total + deck.cards.filter((card) => card.status === "known").length, 0);

  const openModal = () => {
    setShowModal(true);
    setSelectedFile(null);
    setTitle("");
    setSubject("");
    setError("");
  };

  const closeModal = () => {
    if (isUploading) return;

    setShowModal(false);
    setSelectedFile(null);
    setTitle("");
    setSubject("");
    setError("");
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedExtensions = [".pdf", ".docx", ".txt"];
    const fileName = file.name.toLowerCase();

    const isValidType = allowedExtensions.some((extension) =>
      fileName.endsWith(extension)
    );

    if (!isValidType) {
      setSelectedFile(null);
      setError("Only PDF, DOCX, and TXT files are allowed.");
      return;
    }
    const maxSize = 10 * 1024 * 1024;

    if (file.size > maxSize) {
      setSelectedFile(null);
      setError("File size must be less than 10 MB.");
      return;
    }

    setSelectedFile(file);
    setError("");

    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!selectedFile) {
      setError("Please select a document.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter a document title.");
      return;
    }

    if (!subject.trim()) {
      setError("Please enter a subject.");
      return;
    }

    setError("");
    setIsUploading(true);

    try {
      const extraction = await extractDocumentText(selectedFile);
      const extension = selectedFile.name
        .split(".")
        .pop()
        .toUpperCase();

      const newDocument = {
        id: crypto.randomUUID
          ? crypto.randomUUID()
          : String(Date.now()),
        name: `${title.trim()}.${extension.toLowerCase()}`,
        subject: subject.trim(),
        type: extension,
        size: `${(
          selectedFile.size /
          (1024 * 1024)
        ).toFixed(2)} MB`,
        status: "Ready",
        uploadedAt: "Just now",
        mimeType: selectedFile.type || "application/octet-stream",
        extractedText: extraction.text,
        extractionTruncated: extraction.truncated,
        fileBlob: selectedFile,
      };
      await saveDocument(newDocument, user?.id);
      const nextDocuments = [newDocument, ...documents];
      saveDocuments(nextDocuments);
      closeModal();
    } catch (uploadError) {
      setError(uploadError.message || "The document could not be uploaded.");
    } finally {
      setIsUploading(false);
    }
  };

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
      await removeDocument(id, user?.id);
      const updatedDocuments = documents.filter((document) => document.id !== id);
      saveDocuments(updatedDocuments);
    } catch (deleteError) {
      setError(deleteError.message || "The document could not be deleted.");
    }
  };

  const handleOpenDocument = (document) => {
    setSelectedDocument(document);
  };

  const handleStudyFileChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedExtensions = [".pdf", ".docx", ".txt"];
    const fileName = file.name.toLowerCase();
    const isValidType = allowedExtensions.some((extension) =>
      fileName.endsWith(extension)
    );

    if (!isValidType) {
      setGenerationError("Only PDF, DOCX, and TXT files are allowed for study generation.");
      setStudyFile(null);
      setSelectedStudioDocumentId("");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setGenerationError("This file is larger than 10 MB. Choose a smaller document.");
      setStudyFile(null);
      setSelectedStudioDocumentId("");
      return;
    }

    setGenerationError("");
    setSelectedStudioDocumentId("");
    setStudioSummary("");
    setStudioQuizSet(null);
    setGeneratedStudy(DEFAULT_GENERATED_SET);
    setIsProcessingDocument(true);
    try {
      const extraction = await extractDocumentText(file);
      if (extraction.text.trim().length < 30) throw new Error("This file did not contain enough readable text. Try a text-based PDF, DOCX, or TXT file.");
      const extension = file.name.split(".").pop().toUpperCase();
      const documentEntry = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        name: file.name,
        title: file.name.replace(/\.[^.]+$/, ""),
        subject: "Document study",
        type: extension,
        size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        status: "Ready",
        uploadedAt: "Just now",
        mimeType: file.type || "application/octet-stream",
        extractedText: extraction.text,
        extractionTruncated: extraction.truncated,
        fileBlob: file,
      };
      await saveDocument(documentEntry, user?.id);
      const nextDocuments = [documentEntry, ...documents.filter((entry) => entry.id !== documentEntry.id)];
      saveDocuments(nextDocuments);
      setSelectedStudioDocumentId(documentEntry.id);
      setStudyFile(file);
      setStudyContent(extraction.text);
      setStudioSummary("");
      setStudioQuizSet(null);
      setStudioNotice(extraction.truncated ? "Document saved. AI requests will use the first 12,000 characters." : "Document processed and ready.");
    } catch (error) {
      setStudyFile(null);
      setGenerationError(error.message || "This document could not be read.");
    } finally {
      setIsProcessingDocument(false);
    }
  };

  const selectedStudioDocument = documents.find((entry) => entry.id === selectedStudioDocumentId) || null;
  const studioSourceText = selectedStudioDocument?.extractedText || "";
  const studioSubject = selectedStudioDocument?.subject || "Document study";
  const studioTopic = selectedStudioDocument?.title || selectedStudioDocument?.name?.replace(/\.[^.]+$/, "") || "Document review";

  const validateStudioSource = () => {
    if (!selectedStudioDocument) {
      setGenerationError("Upload a document or select one from your library first.");
      return false;
    }
    if (studioSourceText.trim().length < 30) {
      setGenerationError("This document has no usable extracted text. Re-upload a readable PDF, DOCX, or TXT file.");
      return false;
    }
    setGenerationError("");
    return true;
  };

  const runStudioSummary = async () => {
    if (isGenerating || isProcessingDocument || !validateStudioSource()) return;
    setIsGenerating(true);
    setStudioNotice("");
    setStudioSummary("");
    setStudioQuizSet(null);
    setGeneratedStudy(DEFAULT_GENERATED_SET);
    setActiveTab("summary");
    try {
      const result = await generateStudyMaterial({
        subject: studioSubject,
        topic: studioTopic,
        level: "Intermediate",
        language,
        focus: "Document summary",
        materialType: "summary",
        content: studioSourceText.slice(0, 12000),
      });
      setStudioSummary(result.summary);
      setGeneratedStudy({ ...DEFAULT_GENERATED_SET, summary: result.summary });
    } catch (requestError) {
      setGenerationError(requestError.message || "Summary generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const runStudioMcqs = async () => {
    if (isGenerating || isProcessingDocument || !validateStudioSource()) return;
    setIsGenerating(true);
    setStudioNotice("");
    setStudioSummary("");
    setStudioQuizSet(null);
    setGeneratedStudy(DEFAULT_GENERATED_SET);
    setActiveTab("mcqs");
    try {
      const generated = await generatePracticeSet({
        subject: studioSubject,
        topic: studioTopic,
        difficulty: "Medium",
        questionCount: 5,
        language,
        content: studioSourceText.slice(0, 12000),
      });
      const saved = await saveQuizSet({ ...generated, sourceDocumentName: selectedStudioDocument.name });
      setStudioQuizSet(saved);
      setGeneratedStudy({
        ...DEFAULT_GENERATED_SET,
        mcqs: saved.questions.map((item) => ({ question: item.question, options: item.mcq, answer: item.correctMcq, explanation: item.explanation })),
      });
      setStudioNotice("MCQs were generated from this document and saved to Quiz Center.");
    } catch (requestError) {
      setGenerationError(requestError.message || "MCQ generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const startStudioQuiz = async () => {
    if (isGenerating || isProcessingDocument || !validateStudioSource()) return;
    if (studioQuizSet) {
      navigate(`/quizzes?set=${encodeURIComponent(studioQuizSet.id)}&start=1`);
      return;
    }
    setIsGenerating(true);
    setStudioNotice("");
    setStudioSummary("");
    setStudioQuizSet(null);
    setGeneratedStudy(DEFAULT_GENERATED_SET);
    setActiveTab("quiz");
    try {
      const generated = await generatePracticeSet({
        subject: studioSubject,
        topic: studioTopic,
        difficulty: "Medium",
        questionCount: 5,
        language,
        content: studioSourceText.slice(0, 12000),
      });
      const saved = await saveQuizSet({ ...generated, sourceDocumentName: selectedStudioDocument.name });
      navigate(`/quizzes?set=${encodeURIComponent(saved.id)}&start=1`);
    } catch (requestError) {
      setGenerationError(requestError.message || "The quiz could not be started. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const saveStudioSummary = () => {
    if (!studioSummary || !user?.id) return;
    const key = `vivaMateSavedSummaries:${user.id}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      const next = [{ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), documentName: selectedStudioDocument?.name || "Study document", summary: studioSummary, savedAt: new Date().toISOString() }, ...saved].slice(0, 50);
      localStorage.setItem(key, JSON.stringify(next));
      setStudioNotice("Summary saved on this device.");
    } catch {
      setGenerationError("The summary could not be saved in this browser.");
    }
  };

  const handleGenerateStudyMaterial = async (materialType) => {
    if (!studySubject.trim()) {
      setGenerationError("Please select or enter a subject.");
      return;
    }

    if (!studyTopic.trim()) {
      setGenerationError("Please add a topic or focus area.");
      return;
    }

    const sourceText = studyContent.trim();

    if (sourceText.length < 30) {
      setGenerationError("Paste at least 30 characters of notes or upload a readable PDF, DOCX, or TXT document.");
      return;
    }

    setGenerationError("");
    setActiveTab(materialType);
    setIsGenerating(true);
    try {
      let focus = "General study";
      try { focus = JSON.parse(localStorage.getItem(preferencesKey) || "{}").studyFocus || focus; } catch { /* Use the general study default. */ }
      const generated = await generateStudyMaterial({
        subject: studySubject,
        topic: studyTopic,
        level: difficulty,
        language,
        focus,
        content: sourceText,
        materialType,
      });
      setGeneratedStudy({ ...DEFAULT_GENERATED_SET, ...generated });
      setActiveTab(materialType);
    } catch (error) {
      setGenerationError(error.message || "Study material could not be generated.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateTopicCards = async () => {
    if (!studySubject.trim() || !studyTopic.trim()) {
      setGenerationError("Choose a subject and enter a topic to generate flashcards.");
      return;
    }
    setGenerationError("");
    setIsGenerating(true);
    try {
      const flashcards = await generateFlashcards({ subject: studySubject, topic: studyTopic, language, count: 10, content: studyContent.trim().length >= 30 ? studyContent.trim() : undefined });
      setGeneratedStudy((previous) => ({ ...previous, flashcards }));
      setActiveTab("flashcards");
    } catch (error) {
      setGenerationError(error.message || "Flashcards could not be generated.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveFlashcards = async () => {
    if (!generatedStudy.flashcards.length) return;
    setIsSavingDeck(true);
    setDeckError("");
    try {
      const deck = await saveFlashcardDeck({
        name: `${studyTopic || "Study"} Flashcards`,
        subject: studySubject,
        topic: studyTopic,
        cards: generatedStudy.flashcards,
      });
      setSavedDecks((previous) => [deck, ...previous]);
      setSelectedDeckId(deck.id);
      setFlippedCard(null);
    } catch (saveError) {
      setDeckError(saveError.message);
    } finally {
      setIsSavingDeck(false);
    }
  };

  const handleDeleteDeck = async (deckId) => {
    try {
      await deleteFlashcardDeck(deckId);
      setSavedDecks((previous) => previous.filter((deck) => deck.id !== deckId));
      if (selectedDeckId === deckId) setSelectedDeckId(null);
      setFlippedCard(null);
    } catch (deleteError) {
      setDeckError(deleteError.message);
    }
  };

  const persistDeck = async (deckId, cards) => {
    setDeckError("");
    try {
      const updated = await updateFlashcardDeck(deckId, { cards });
      setSavedDecks((previous) => previous.map((deck) => deck.id === updated.id ? updated : deck));
      return true;
    } catch (updateError) {
      setDeckError(updateError.message);
      return false;
    }
  };

  const saveCardEdit = async (deck) => {
    const cardIndex = Number(editingCard);
    if (!cardDraft.front.trim() || !cardDraft.back.trim()) {
      setDeckError("A flashcard needs both a front and a back.");
      return;
    }
    const cards = deck.cards.map((card, index) => index === cardIndex ? { ...card, ...cardDraft } : card);
    if (await persistDeck(deck.id, cards)) setEditingCard(null);
  };

  const addManualCard = async (deck) => {
    if (!manualCard.front.trim() || !manualCard.back.trim()) {
      setDeckError("Enter both sides of the new flashcard.");
      return;
    }
    if (deck.cards.length >= 100) {
      setDeckError("A deck can contain up to 100 cards.");
      return;
    }
    if (await persistDeck(deck.id, [...deck.cards, { ...manualCard, status: "new" }])) setManualCard({ front: "", back: "" });
  };

  const removeDeckCard = async (deck, index) => {
    if (deck.cards.length <= 1) {
      setDeckError("Keep at least one card in a deck, or delete the entire deck.");
      return;
    }
    await persistDeck(deck.id, deck.cards.filter((_, cardIndex) => cardIndex !== index));
  };

  const resetStudyWorkspace = () => {
    setStudySubject("");
    setStudyTopic("");
    setStudyContent("");
    setStudyFile(null);
    setDifficulty("Intermediate");
    setLanguage("English");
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
            {mode === "studio" ? "DOCUMENT-BASED LEARNING" : mode === "flashcards" ? "MY FLASHCARDS" : "YOUR STUDY LIBRARY"}
          </span>

          <h1>{mode === "studio" ? "AI Study Studio" : mode === "flashcards" ? "Remember more. Learn smarter." : "My Documents"}</h1>

          <p>
            {mode === "studio"
              ? "Turn your study documents into useful learning material."
              : mode === "flashcards"
                ? "Create focused decks, review what you know, and keep every card in your account."
                : "Manage your study materials in one place. Upload a document to preview it and open its workspace."}
          </p>
        </div>

        {mode === "library" ? (
          <button className="documents-primary-button" onClick={openModal}>
            <span><PlusIcon size={14} /></span> Upload Document
          </button>
        ) : mode === "flashcards" ? (
          <button className="documents-primary-button" onClick={() => document.getElementById("study-form")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <span><PlusIcon size={14} /></span> Create Deck
          </button>
        ) : (
          <button className="documents-secondary-button" onClick={() => navigate("/documents")}>
            Choose a saved document
          </button>
        )}
      </section>

      {mode === "library" ? (
        <section className="documents-stats-grid">
          <div className="documents-stat-card"><div className="documents-stat-icon purple"><BookOpenIcon size={16} /></div><div><span>Total Documents</span><strong>{documents.length}</strong></div></div>
          <div className="documents-stat-card"><div className="documents-stat-icon blue"><SparkIcon size={16} /></div><div><span>Ready for Learning</span><strong>{readyDocuments}</strong></div></div>
          <div className="documents-stat-card"><div className="documents-stat-icon green"><CheckIcon size={16} /></div><div><span>Subjects Covered</span><strong>{Math.max(subjects.length - 1, 0)}</strong></div></div>
        </section>
      ) : mode === "flashcards" ? (
        <section className="documents-stats-grid flashcard-summary-stats">
          <div className="documents-stat-card"><div className="documents-stat-icon purple"><BookOpenIcon size={16} /></div><div><span>Saved decks</span><strong>{savedDecks.length}</strong></div></div>
          <div className="documents-stat-card"><div className="documents-stat-icon blue"><SparkIcon size={16} /></div><div><span>Total cards</span><strong>{totalFlashcards}</strong></div></div>
          <div className="documents-stat-card"><div className="documents-stat-icon green"><CheckIcon size={16} /></div><div><span>Cards reviewed</span><strong>{reviewedFlashcards}</strong></div></div>
        </section>
      ) : null}

      {mode !== "library" && <section className="study-workspace-panel" id="study-form">
        <div className="study-workspace-header">
          <div>
            <span className="documents-eyebrow">{mode === "flashcards" ? "FLASHCARD BUILDER" : "DOCUMENT BASED LEARNING"}</span>
            <h2>{mode === "flashcards" ? "Create a focused deck" : "Choose a document and get started"}</h2>
          </div>
        </div>

        <div className="study-workspace-grid">
          {mode === "studio" ? <div className="study-form studio-document-picker">
            <div className="studio-picker-title"><span className="documents-eyebrow">YOUR SOURCE</span><h3>Upload or select a document</h3><p>We’ll use its extracted text as the source for each action.</p></div>
            <div className="studio-document-actions">
              <button type="button" className="documents-primary-button" onClick={() => studyFileInputRef.current?.click()} disabled={isProcessingDocument || isGenerating}>
                <span><PlusIcon size={14} /></span>{isProcessingDocument ? "Processing document…" : "Upload Document"}
              </button>
              <label className="documents-form-field studio-existing-select" htmlFor="study-source-document">
                <span>Select Existing Document</span>
                <select id="study-source-document" value={selectedStudioDocumentId} onChange={(event) => {
                  setSelectedStudioDocumentId(event.target.value);
                  setStudioSummary(""); setStudioQuizSet(null); setGeneratedStudy(DEFAULT_GENERATED_SET); setGenerationError(""); setStudioNotice("");
                }}>
                  <option value="">Choose from your library</option>
                  {documents.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
            </div>
            <input ref={studyFileInputRef} type="file" accept=".pdf,.docx,.txt" onChange={handleStudyFileChange} hidden />
            <p className="studio-supported-types">Supported: PDF, DOCX, TXT · up to 10 MB</p>
            {error && <div className="documents-form-error" role="alert"><span>!</span>{error}</div>}
            {selectedStudioDocument ? <article className="studio-selected-document">
              <div className="studio-file-badge">{selectedStudioDocument.type || selectedStudioDocument.name.split(".").pop()?.toUpperCase()}</div>
              <div className="studio-selected-file-details"><strong>{selectedStudioDocument.name}</strong><span>{selectedStudioDocument.type || "Document"} · {selectedStudioDocument.size || "Saved document"}</span></div>
              <span className={`studio-processing-status ${studioSourceText.length >= 30 ? "ready" : "needs-text"}`}>{studioSourceText.length >= 30 ? "Ready" : "Text unavailable"}</span>
            </article> : <div className="studio-no-document"><div className="documents-empty-icon"><FileIcon size={18} /></div><strong>No document selected</strong><span>Upload a file or choose one from your library.</span></div>}
            {isProcessingDocument && <div className="studio-processing-line" role="status"><span className="study-spinner" /> Extracting document text…</div>}
            {generationError && <div className="documents-form-error" role="alert"><span>!</span>{generationError}</div>}
            {studioNotice && <div className="studio-notice" role="status">{studioNotice}</div>}
            <div className="studio-generation-actions">
              <button type="button" className="documents-primary-button" onClick={runStudioSummary} disabled={isGenerating || isProcessingDocument || studioSourceText.length < 30}>
                {isGenerating && activeTab === "summary" ? "Generating summary…" : "Generate Summary"}
              </button>
              <button type="button" className="documents-secondary-button studio-mcq-action" onClick={runStudioMcqs} disabled={isGenerating || isProcessingDocument || studioSourceText.length < 30}>
                {isGenerating && activeTab === "mcqs" ? "Generating MCQs…" : "Generate MCQs"}
              </button>
              <button type="button" className="documents-secondary-button studio-start-action" onClick={startStudioQuiz} disabled={isGenerating || isProcessingDocument || studioSourceText.length < 30}>
                {isGenerating && activeTab !== "summary" && activeTab !== "mcqs" ? "Preparing quiz…" : "Start Quiz"}
              </button>
            </div>
          </div> : <div className="study-form">
            <div className="study-form-row two-col">
              <div className="documents-form-field">
                <label htmlFor="study-subject">Subject</label>
                <select
                  id="study-subject"
                  value={studySubject}
                  onChange={(event) => setStudySubject(event.target.value)}
                >
                  <option value="">Choose a subject</option>
                  {subjectOptions.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div className="documents-form-field">
                <label htmlFor="study-difficulty">Difficulty</label>
                <select
                  id="study-difficulty"
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value)}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div className="documents-form-field">
              <label htmlFor="study-topic">Topic</label>
              <input
                id="study-topic"
                type="text"
                placeholder="e.g. Normalization in SQL"
                value={studyTopic}
                onChange={(event) => setStudyTopic(event.target.value)}
              />
            </div>

            <div className="documents-form-field">
              <label htmlFor="study-notes">Paste study notes</label>
              <textarea
                id="study-notes"
                rows="7"
                placeholder="Paste lecture notes, textbook excerpts, or assignment material here..."
                value={studyContent}
                onChange={(event) => setStudyContent(event.target.value)}
              />
            </div>

            <div className="documents-form-field">
              <label htmlFor="study-language">Language</label>
              <select
                id="study-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                <option value="English">English</option>
                <option value="Urdu">Urdu</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>

            <div className="documents-form-field">
              <label htmlFor="study-source-document">Use a saved document</label>
              <select
                id="study-source-document"
                value={selectedStudioDocumentId}
                onChange={(event) => {
                  const document = documents.find((item) => item.id === event.target.value);
                  if (!document) return;
                  setSelectedStudioDocumentId(document.id);
                  setStudyContent(document.extractedText || "");
                  setStudyFile(null);
                  setStudyTopic(document.name.replace(/\.[^.]+$/, ""));
                  setStudySubject(document.subject || "");
                  if (studyFileInputRef.current) studyFileInputRef.current.value = "";
                }}
              >
                <option value="">Choose a saved document</option>
                {documents.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>

            <div className="study-upload-row">
              <button
                type="button"
                className="documents-secondary-button"
                onClick={() => studyFileInputRef.current?.click()}
              >
                {studyFile ? "Change File" : "Upload PDF / DOCX / TXT"}
              </button>
              <input
                ref={studyFileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleStudyFileChange}
                hidden
              />
              {studyFile && <span className="study-file-name">{studyFile.name}</span>}
            </div>

            {generationError && (
              <div className="documents-form-error">
                <span>!</span>
                {generationError}
              </div>
            )}

            <div className="study-form-actions">
              <button
                type="button"
                className="documents-cancel-button"
                onClick={resetStudyWorkspace}
              >
                Clear
              </button>
              <button
                type="button"
                className="documents-secondary-button"
                onClick={() => navigate(`/quizzes?subject=${encodeURIComponent(studySubject)}&topic=${encodeURIComponent(studyTopic)}`)}
                disabled={!studySubject.trim() || !studyTopic.trim()}
              >
                Continue in Quiz Center
              </button>
            </div>
            <div className="study-generation-actions" aria-label="Choose one AI output">
              {mode === "flashcards" ? (
                <button type="button" className="documents-primary-button" onClick={studyContent.trim().length >= 30 ? () => handleGenerateStudyMaterial("flashcards") : handleGenerateTopicCards} disabled={isGenerating}>
                  {isGenerating ? "Generating…" : studyContent.trim().length >= 30 ? "Generate from notes" : "Generate from topic"}
                </button>
              ) : [
                ["summary", "Generate Summary"],
                ["keyPoints", "Generate Key Points"],
                ["mcqs", "Generate MCQs"],
                ["vivaQuestions", "Generate Viva Questions"],
                ["flashcards", "Generate Flashcards"],
              ].map(([type, label]) => (
                <button key={type} type="button" className={activeTab === type && isGenerating ? "documents-primary-button" : "documents-secondary-button"} onClick={() => handleGenerateStudyMaterial(type)} disabled={isGenerating}>
                  {isGenerating && activeTab === type ? "Generating…" : label}
                </button>
              ))}
            </div>
          </div>}

          <div className="study-output-panel">
            {mode === "studio" ? isGenerating ? (
              <div className="study-loading-state">
                <div className="study-spinner" />
                <p>{activeTab === "mcqs" ? "Generating document based MCQs…" : activeTab === "summary" ? "Reading the selected document and preparing its summary…" : "Building your document quiz…"}</p>
              </div>
            ) : studioSummary ? <div className="study-output-body studio-result-panel">
              <div className="study-output-heading"><span className="documents-eyebrow">SUMMARY · {selectedStudioDocument?.name}</span><h3>Document Summary</h3></div>
              <p className="studio-summary-text">{studioSummary}</p>
              <div className="studio-result-actions">
                <button type="button" className="documents-secondary-button" onClick={async () => {
                  try { await navigator.clipboard.writeText(studioSummary); setStudioNotice("Summary copied to clipboard."); }
                  catch { setGenerationError("Clipboard access is unavailable in this browser."); }
                }}>Copy</button>
                <button type="button" className="documents-secondary-button" onClick={saveStudioSummary}>Save Summary</button>
              </div>
            </div> : studioQuizSet && generatedStudy.mcqs.length ? <div className="study-output-body studio-result-panel">
              <div className="study-output-heading"><span className="documents-eyebrow">SAVED TO QUIZ CENTER · {selectedStudioDocument?.name}</span><h3>Multiple Choice Questions</h3></div>
              <div className="study-quiz-list">
                {generatedStudy.mcqs.map((item, index) => <article className="study-quiz-item" key={`${studioQuizSet.id}-${index}`}>
                  <strong>{index + 1}. {item.question}</strong>
                  <ol type="A">{item.options.map((option, optionIndex) => <li key={`${optionIndex}-${option}`}>{option}</li>)}</ol>
                  <p className="study-answer"><strong>Correct answer:</strong> {item.answer}</p>
                  <p className="studio-mcq-explanation">{item.explanation}</p>
                </article>)}
              </div>
              <div className="studio-result-actions"><button type="button" className="documents-secondary-button" onClick={() => navigate(`/quizzes?set=${encodeURIComponent(studioQuizSet.id)}`)}>Open in Quiz Center</button></div>
            </div> : (
              <div className="study-empty-state studio-empty-state">
                <div className="documents-empty-icon"><SparkIcon size={18} /></div>
                <h3>{selectedStudioDocument ? "Your study result will appear here" : "Start with a document"}</h3>
                <p>{selectedStudioDocument ? "Choose Generate Summary, Generate MCQs, or Start Quiz. Each action uses only this document’s extracted text." : "Upload a PDF, DOCX, or TXT file, or select a document from your library."}</p>
              </div>
            ) : isGenerating ? (
              <div className="study-loading-state">
                <div className="study-spinner" />
                <p>Preparing {activeTab === "keyPoints" ? "key points" : activeTab === "vivaQuestions" ? "viva questions" : activeTab}…</p>
              </div>
            ) : generatedStudy[activeTab] && (typeof generatedStudy[activeTab] !== "object" || generatedStudy[activeTab].length > 0) ? (
              <div className="study-output-body">
                <div className="study-output-heading"><span className="documents-eyebrow">YOUR GENERATED RESULT</span><h3>{activeTab === "keyPoints" ? "Key Points" : activeTab === "mcqs" ? "Practice Questions" : activeTab === "vivaQuestions" ? "Viva Questions" : activeTab === "flashcards" ? "Flashcards" : "Study Summary"}</h3></div>
                {activeTab === "summary" && (
                  <p>{generatedStudy.summary}</p>
                )}

                {activeTab === "keyPoints" && (
                  <div>
                    <h3>Key Points</h3>
                    <ul>
                      {generatedStudy.keyPoints.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeTab === "mcqs" && (
                  <div>
                    <h3>Practice Questions</h3>
                    <div className="study-quiz-list">
                      {generatedStudy.mcqs.map((item, index) => (
                        <div className="study-quiz-item" key={`${item.question}-${index}`}>
                          <strong>{index + 1}. {item.question}</strong>
                          <ul>
                            {item.options.map((option) => (
                              <li key={option}>{option}</li>
                            ))}
                          </ul>
                          <span className="study-answer">Answer: {item.answer}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "vivaQuestions" && (
                  <div>
                    <h3>Viva Questions</h3>
                    <ul>
                      {generatedStudy.vivaQuestions.map((question, index) => (
                        <li key={question}>{index + 1}. {question}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeTab === "flashcards" && (
                  <div>
                    <div className="documents-section-heading">
                      <h3>Flashcards</h3>
                      <button className="documents-primary-button" onClick={handleSaveFlashcards} disabled={isSavingDeck || !generatedStudy.flashcards.length}>
                        {isSavingDeck ? "Saving…" : "Save deck"}
                      </button>
                    </div>
                    <div className="study-flashcard-grid">
                      {generatedStudy.flashcards.map((card, index) => (
                        <div className="study-flashcard" key={`${card.front}-${index}`}>
                          <span>{flippedCard === `generated-${index}` ? "Back" : "Front"}</span>
                          <strong>{flippedCard === `generated-${index}` ? card.back : card.front}</strong>
                          <button className="text-button" type="button" onClick={() => setFlippedCard((active) => active === `generated-${index}` ? null : `generated-${index}`)}>
                            {flippedCard === `generated-${index}` ? "Show front" : "Flip card"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="study-empty-state">
                <div className="documents-empty-icon"><SparkIcon size={18} /></div>
                <h3>Choose one study action</h3>
                <p>Add notes or choose a saved document, then request a summary, key points, quiz questions, viva prompts, or flashcards.</p>
              </div>
            )}
          </div>
        </div>
      </section>}

      {mode === "flashcards" && <section className="study-workspace-panel saved-decks-panel">
        <div className="study-workspace-header">
          <div>
            <span className="documents-eyebrow">SAVED TO YOUR ACCOUNT</span>
            <h2>Flashcard decks</h2>
          </div>
          <span>{savedDecks.length} saved</span>
        </div>
        {deckError && <div className="documents-form-error" role="alert"><span>!</span>{deckError}</div>}
        {savedDecks.length ? (
          <div className="saved-deck-list">
            {savedDecks.map((deck) => (
              <article className={`saved-deck-card ${selectedDeckId === deck.id ? "selected" : ""}`} key={deck.id}>
                <div className="saved-deck-heading">
                  <button type="button" className="saved-deck-select" onClick={() => { setSelectedDeckId(deck.id); setFlippedCard(null); }}>
                    <strong>{deck.name}</strong>
                    <span>{deck.subject} · {deck.cards.length} cards</span>
                  </button>
                  <button type="button" className="text-button" onClick={() => handleDeleteDeck(deck.id)}>Delete</button>
                </div>
                {selectedDeckId === deck.id && (
                  <>
                    <div className="study-flashcard-grid">
                      {deck.cards.map((card, index) => {
                        const cardId = `${deck.id}-${index}`;
                        const isFlipped = flippedCard === cardId;
                        return (
                          <article className="saved-flashcard-item" key={cardId}>
                            {editingCard === String(index) ? (
                              <div className="saved-card-edit-form">
                                <input aria-label="Card front" value={cardDraft.front} onChange={(event) => setCardDraft((previous) => ({ ...previous, front: event.target.value }))} />
                                <textarea aria-label="Card back" rows={3} value={cardDraft.back} onChange={(event) => setCardDraft((previous) => ({ ...previous, back: event.target.value }))} />
                                <button type="button" className="text-button" onClick={() => saveCardEdit(deck)}>Save changes</button>
                              </div>
                            ) : (
                              <button type="button" className="study-flashcard saved-flashcard" onClick={() => setFlippedCard(isFlipped ? null : cardId)}>
                                <span>{isFlipped ? "Back · tap to flip" : "Front · tap to flip"}</span>
                                <strong>{isFlipped ? card.back : card.front}</strong>
                              </button>
                            )}
                            <div className="saved-card-actions">
                              <span>{card.status === "known" ? "Known" : card.status === "review" ? "Needs review" : "New"}</span>
                              <button type="button" className="text-button" onClick={() => persistDeck(deck.id, deck.cards.map((item, cardIndex) => cardIndex === index ? { ...item, status: item.status === "known" ? "review" : "known" } : item))}>
                                {card.status === "known" ? "Review again" : "Mark known"}
                              </button>
                              <button type="button" className="text-button" onClick={() => { setEditingCard(String(index)); setCardDraft({ front: card.front, back: card.back }); }}>Edit</button>
                              <button type="button" className="text-button" onClick={() => removeDeckCard(deck, index)}>Remove</button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                    <form className="manual-flashcard-form" onSubmit={(event) => { event.preventDefault(); addManualCard(deck); }}>
                      <input placeholder="New card front" value={manualCard.front} onChange={(event) => setManualCard((previous) => ({ ...previous, front: event.target.value }))} />
                      <textarea rows={2} placeholder="New card back" value={manualCard.back} onChange={(event) => setManualCard((previous) => ({ ...previous, back: event.target.value }))} />
                      <button className="secondary-button" type="submit">Add flashcard</button>
                    </form>
                  </>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="study-empty-state"><h3>No saved decks yet</h3><p>Generate flashcards from your notes and save a deck to your account.</p></div>
        )}
      </section>}

      {mode === "library" && <>
      <section className="documents-toolbar">
        <div className="documents-search-box">
          <span><SearchIcon size={15} /></span>

          <input
            type="search"
            placeholder="Search documents..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          className="documents-subject-filter"
          value={subjectFilter}
          onChange={(event) =>
            setSubjectFilter(event.target.value)
          }
        >
          {subjects.map((item) => (
            <option key={item} value={item}>
              {item === "All" ? "All Subjects" : item}
            </option>
          ))}
        </select>
      </section>

      <section className="documents-list-section">
        <div className="documents-section-heading">
          <div>
            <span className="documents-eyebrow">
              YOUR MATERIAL
            </span>

            <h2>Recent Documents</h2>
          </div>

          <span className="documents-count">
            {filteredDocuments.length}{" "}
            {filteredDocuments.length === 1
              ? "document"
              : "documents"}
          </span>
        </div>

        {filteredDocuments.length === 0 ? (
          <div className="documents-empty-state">
            <div className="documents-empty-icon">📄</div>

            <h3>No documents found</h3>

            <p>
              Upload your first study document or change
              your search filters.
            </p>

            <button
              className="documents-secondary-button"
              onClick={openModal}
            >
              Upload Your First Document
            </button>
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

                  <p className="document-subject">
                    {document.subject}
                  </p>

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

      {showModal && (
        <div
          className="documents-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            className="documents-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-document-title"
          >
            <div className="documents-modal-header">
              <div>
                <span className="documents-eyebrow">
                  STUDY MATERIAL
                </span>

                <h2 id="upload-document-title">
                  Upload Document
                </h2>

                <p>
                  Add your notes or lecture material to
                  your learning library.
                </p>
              </div>

              <button
                className="documents-modal-close"
                onClick={closeModal}
                disabled={isUploading}
                aria-label="Close upload modal"
              >
                ×
              </button>
            </div>

            <form
              className="documents-upload-form"
              onSubmit={handleUpload}
            >
              <button
                type="button"
                className={`documents-drop-zone ${
                  selectedFile ? "has-file" : ""
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="documents-upload-icon">
                  {selectedFile ? <CheckIcon size={18} /> : <ArrowRightIcon size={18} />}
                </div>

                {selectedFile ? (
                  <>
                    <strong>{selectedFile.name}</strong>
                    <span>
                      Click to choose a different file
                    </span>
                  </>
                ) : (
                  <>
                    <strong>
                      Choose a document to upload
                    </strong>

                    <span>
                      PDF, DOCX, or TXT • Maximum 10 MB
                    </span>
                  </>
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileChange}
                hidden
              />

              <div className="documents-form-field">
                <label htmlFor="document-title">
                  Document Title
                </label>

                <input
                  id="document-title"
                  type="text"
                  placeholder="e.g. Database Normalization"
                  value={title}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                />
              </div>

              <div className="documents-form-field">
                <label htmlFor="document-subject">
                  Subject
                </label>

                <input
                  id="document-subject"
                  type="text"
                  placeholder="e.g. Database Systems"
                  value={subject}
                  onChange={(event) =>
                    setSubject(event.target.value)
                  }
                />
              </div>

              {error && (
                <div className="documents-form-error">
                  <span>!</span>
                  {error}
                </div>
              )}

              <div className="documents-modal-actions">
                <button
                  type="button"
                  className="documents-cancel-button"
                  onClick={closeModal}
                  disabled={isUploading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="documents-primary-button"
                  disabled={isUploading}
                >
                  {isUploading
                    ? "Uploading..."
                    : "Upload Document"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                <p>Open the extracted text, ask grounded questions, or prepare study material from this document.</p>
              </div>
              <button className="documents-modal-close" onClick={() => setSelectedDocument(null)} aria-label="Close document details">×</button>
            </div>
            <div className="documents-meta">
              <span>Subject: {selectedDocument.subject}</span>
              <span>Type: {selectedDocument.type}</span>
              <span>Size: {selectedDocument.size}</span>
              <span>Added: {selectedDocument.uploadedAt}</span>
            </div>
            <div className="documents-modal-actions">
              <button className="documents-primary-button" onClick={() => navigate(`/study-studio?documentId=${encodeURIComponent(selectedDocument.id)}`)}>Open in AI Study Studio</button>
              <button className="documents-secondary-button" onClick={() => navigate(`/documents/${selectedDocument.id}`)}>Open Document Workspace</button>
            </div>
          </div>
        </div>
      )}
      </>}
    </div>
  );
}

export default Documents;
