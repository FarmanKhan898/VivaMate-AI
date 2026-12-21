import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  ArrowRightIcon,
  CheckIcon,
  PencilIcon,
  SparkIcon,
  TrendingIcon,
} from "../components/Icons";
import { evaluateVivaAnswer, generatePracticeSet, getQuizSets, saveQuizAttempt, saveQuizSet } from "../services/studyService";
import { useAuth } from "../hooks/useAuth";

function Quizzes({ mode = "quiz" }) {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [generatedSets, setGeneratedSets] = useState([]);
  const [selectedSetId, setSelectedSetId] = useState(() => searchParams.get("set") || null);
  const [generator, setGenerator] = useState({ subject: searchParams.get("subject") || "", topic: searchParams.get("topic") || "", difficulty: "Medium", questionCount: 5, language: "English" });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatorError, setGeneratorError] = useState("");

  useEffect(() => {
    let active = true;
    getQuizSets().then(async (sets) => {
      if (!active) return;
      if (!sets.length && user?.id) {
        const setsKey = `vivaMateGeneratedSets:${user.id}`;
        const latestKey = `vivaMateLatestSet:${user.id}`;
        try {
          const legacy = JSON.parse(localStorage.getItem(setsKey) || "[]");
          const latest = JSON.parse(localStorage.getItem(latestKey) || "null");
          const candidates = [...(Array.isArray(legacy) ? legacy : []), ...(latest ? [latest] : [])];
          const unique = [...new Map(candidates.filter((item) => item?.subject && item?.topic && Array.isArray(item.questions)).map((item) => [item.id || `${item.subject}:${item.topic}:${item.createdAt}`, item])).values()];
          for (const item of unique.slice(0, 50)) {
            if (item.questions.length < 3 || item.questions.length > 15) continue;
            const saved = await saveQuizSet(item);
            sets.push(saved);
          }
          if (sets.length) { localStorage.removeItem(setsKey); localStorage.removeItem(latestKey); }
        } catch (error) { setGeneratorError(`Saved browser quizzes could not all be migrated: ${error.message}`); }
      }
      if (active) {
        setGeneratedSets(sets);
        const requestedSetId = searchParams.get("set");
        const requestedSet = sets.find((item) => item.id === requestedSetId);
        setSelectedSetId(requestedSet?.id || sets[0]?.id || null);
      }
    })
      .catch((error) => active && setGeneratorError(error.message || "Saved quiz sets could not be loaded."));
    return () => { active = false; };
  }, [user?.id, searchParams]);

  const generateSet = async (event) => {
    event.preventDefault(); setGeneratorError(""); setIsGenerating(true);
    try {
      const generated = await generatePracticeSet(generator);
      const saved = await saveQuizSet(generated);
      setGeneratedSets((previous) => [saved, ...previous]);
      setSelectedSetId(saved.id);
    } catch (error) { setGeneratorError(error.message || "Quiz set could not be generated."); }
    finally { setIsGenerating(false); }
  };

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [submittedAnswers, setSubmittedAnswers] = useState([]);
  const [sessionResults, setSessionResults] = useState([]);
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizStarted, setQuizStarted] = useState(() => searchParams.get("start") === "1");
  const [isEvaluating, setIsEvaluating] = useState(false);

  const selectedSet = useMemo(
    () => generatedSets.find((set) => set.id === selectedSetId) || generatedSets[0] || null,
    [generatedSets, selectedSetId]
  );

  const computeScore = (resultsList = sessionResults) => {
    if (!resultsList.length) return 0;
    return Math.round(resultsList.reduce((total, item) => total + item.score, 0) / resultsList.length);
  };

  const saveHistory = (score, answersList, resultsList) => saveQuizAttempt({
    subject: selectedSet?.subject || "General Topic",
    score,
    activityType: "Mock Viva",
    answers: answersList.map((entry, index) => ({
      question: selectedSet.questions[entry.questionIndex]?.question || "",
      answer: entry.answer,
      score: resultsList[index]?.score || 0,
    })),
  });

  const summarizeFeedback = (results) => {
    if (!results.length) {
      return {
        strengths: ["Build confidence by answering at least one question clearly."],
        weaknesses: ["Practice more concept recall and structured explanations."],
        suggestions: ["Use simpler wording and include a practical example in each answer."],
      };
    }

    const strongResponses = results.filter((item) => item.score >= 75).length;
    const weakResponses = results.filter((item) => item.score < 60).length;

    return {
      strengths: strongResponses
        ? [`Strong answers in ${strongResponses} question${strongResponses === 1 ? "" : "s"}.`]
        : ["You are building good understanding with each attempt."],
      weaknesses: weakResponses
        ? [`Needs more detail in ${weakResponses} question${weakResponses === 1 ? "" : "s"}.`]
        : ["No major weak area detected in this round."],
      suggestions: [
        "Keep every answer short, structured, and tied to a real example.",
        "Review the concept definition before the viva and explain the practical application clearly.",
      ],
    };
  };

  const startQuiz = (set = selectedSet) => {
    if (!set) {
      window.alert("Create an AI-generated study set first from the Subjects page.");
      return;
    }

    setCurrentQuestion(0);
    setSelectedAnswer("");
    setSubmittedAnswers([]);
    setSessionResults([]);
    setAnswerFeedback(null);
    setQuizFinished(false);
    setQuizStarted(true);
    setSelectedSetId(set.id);
  };

  const nextQuestion = async () => {
    const isLastQuestion = currentQuestion === (selectedSet?.questions?.length || 1) - 1;
    if (answerFeedback) {
      if (isLastQuestion) {
        try {
          await saveHistory(computeScore(), submittedAnswers, sessionResults);
        } catch (error) {
          window.alert(`Quiz completed, but its history could not be saved: ${error.message}`);
        }
        setQuizFinished(true);
      } else {
        setCurrentQuestion((previous) => previous + 1);
        setSelectedAnswer("");
        setAnswerFeedback(null);
      }
      return;
    }
    if (!selectedAnswer.trim() || isEvaluating) {
      window.alert("Please select or type an answer first.");
      return;
    }
    setIsEvaluating(true);
    try {
      const current = selectedSet.questions[currentQuestion];
      const options = current.options || current.mcq.map((text, index) => ({ id: `${index + 1}-${index + 1}`, text }));
      const selectedOption = options.find((option) => option.text === selectedAnswer);
      const isMultipleChoice = Boolean(selectedOption);
      const isCorrect = isMultipleChoice && selectedOption.id === (current.correctOptionId || options.find((option) => option.text === current.correctMcq)?.id);
      const evaluation = isMultipleChoice
        ? {
            score: isCorrect ? 100 : 0,
            feedback: `${isCorrect ? "Correct." : `Incorrect. The correct answer is: ${current.correctMcq}.`} ${current.explanation || current.answer}`,
          }
        : await evaluateVivaAnswer(current.question, current.answer, selectedAnswer);
      const nextAnswers = [...submittedAnswers, { questionIndex: currentQuestion, answer: selectedAnswer }];
      const nextResults = [...sessionResults, { questionIndex: currentQuestion, score: evaluation.score, feedback: evaluation.feedback }];

      setAnswerFeedback(evaluation);
      setSessionResults(nextResults);
      setSubmittedAnswers(nextAnswers);
    } catch (error) {
      window.alert(`Could not evaluate your answer: ${error.message}`);
    } finally {
      setIsEvaluating(false);
    }
  };

  const resetQuiz = () => {
    setCurrentQuestion(0);
    setSelectedAnswer("");
    setSubmittedAnswers([]);
    setSessionResults([]);
    setAnswerFeedback(null);
    setQuizFinished(false);
    setQuizStarted(false);
  };

  if (quizStarted && selectedSet) {
    const question = selectedSet.questions[currentQuestion];

    if (quizFinished) {
      const score = computeScore(sessionResults);
      const feedbackSummary = summarizeFeedback(sessionResults);

      return (
        <div className="inner-page">
          <section className="quiz-result-card">
            <div className="result-icon"><SparkIcon size={26} /></div>
            <span className="page-eyebrow">QUIZ COMPLETED</span>
            <h2>Great work!</h2>
            <p>You completed the {selectedSet.subject} viva practice set.</p>

            <div className="result-score">
              <strong>{score}%</strong>
              <span>{submittedAnswers.length} answers reviewed</span>
            </div>

            <div className="dashboard-panel" style={{ marginTop: "18px" }}>
              <div className="panel-heading">
                <div>
                  <span className="panel-eyebrow">FEEDBACK</span>
                  <h3>Performance snapshot</h3>
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-label">Strengths</span>
                  <strong className="stat-value">{feedbackSummary.strengths[0]}</strong>
                  <p>What you did well</p>
                </div>

                <div className="stat-card">
                  <span className="stat-label">Weaknesses</span>
                  <strong className="stat-value">{feedbackSummary.weaknesses[0]}</strong>
                  <p>What to improve</p>
                </div>

                <div className="stat-card">
                  <span className="stat-label">Suggestions</span>
                  <strong className="stat-value">{feedbackSummary.suggestions[0]}</strong>
                  <p>Practice guidance</p>
                </div>
              </div>
            </div>

            <section className="quiz-answer-review" aria-label="Answer review">
              <h3>Review your answers</h3>
              {sessionResults.map((result, index) => {
                const questionIndex = result.questionIndex;
                const prompt = selectedSet.questions[questionIndex];
                return (
                  <details className="quiz-answer-review-item" key={prompt.id || questionIndex}>
                    <summary>Question {index + 1}: {result.score === 100 ? "Correct" : result.score === 0 ? "Review" : `${result.score}%`}</summary>
                    <p><strong>Question:</strong> {prompt.question}</p>
                    <p><strong>Your answer:</strong> {submittedAnswers[index]?.answer}</p>
                    {prompt.correctMcq && <p><strong>Correct option:</strong> {prompt.correctMcq}</p>}
                    <p><strong>Feedback:</strong> {result.feedback}</p>
                  </details>
                );
              })}
            </section>

            <div className="result-actions">
              <button className="primary-button" onClick={() => startQuiz(selectedSet)}>
                Try Again
              </button>

              <button className="secondary-button" onClick={resetQuiz}>
                Back to Quizzes
              </button>
            </div>
          </section>
        </div>
      );
    }

    return (
      <div className="inner-page">
        <section className="quiz-header">
          <div>
            <span className="page-eyebrow">ACTIVE MOCK VIVA</span>
            <h2>{selectedSet.subject}</h2>
          </div>

          <button className="secondary-button" onClick={resetQuiz}>Exit Quiz</button>
        </section>

        <section className="quiz-question-card">
          <div className="quiz-progress-header">
            <span>
              Question {currentQuestion + 1} of {selectedSet.questions.length}
            </span>
            <strong>
              {Math.round(((currentQuestion + 1) / selectedSet.questions.length) * 100)}%
            </strong>
          </div>

          <div className="quiz-progress-bar">
            <span style={{ width: `${((currentQuestion + 1) / selectedSet.questions.length) * 100}%` }} />
          </div>

          <h3>{question.question}</h3>

          <div className="answer-field-block">
            <label>
              Your answer
              <textarea
                value={selectedAnswer}
                onChange={(event) => setSelectedAnswer(event.target.value)}
                rows={6}
                placeholder="Provide a strong viva answer in 2–4 sentences."
                disabled={Boolean(answerFeedback)}
              />
            </label>
          </div>

          <div className="quiz-option-list">
            {(question.options || question.mcq.map((text, index) => ({ id: `${index + 1}-${index + 1}`, text }))).map((option, index) => (
              <button
                key={option.id}
                type="button"
                className={`quiz-option ${selectedAnswer === option.text ? "selected" : ""}`}
                onClick={() => setSelectedAnswer(option.text)}
                disabled={Boolean(answerFeedback)}
              >
                <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                {option.text}
              </button>
            ))}
          </div>

          {answerFeedback && (
            <div className="dashboard-panel" style={{ marginTop: "22px" }}>
              <div className="panel-heading">
                <div>
                  <span className="panel-eyebrow">ANSWER FEEDBACK</span>
                  <h3>Current response review</h3>
                </div>
              </div>

              <p style={{ marginTop: "10px", color: "var(--text-secondary)", fontSize: "11px" }}>
                {answerFeedback.feedback}
              </p>
            </div>
          )}

          <div className="quiz-question-footer">
            <span>Use the model answer as guidance and include your own reasoning.</span>
            <button className="primary-button" onClick={nextQuestion} disabled={isEvaluating || (!answerFeedback && !selectedAnswer.trim())}>
              {isEvaluating ? "Checking answer…" : !answerFeedback ? "Check Answer" : currentQuestion === selectedSet.questions.length - 1 ? "Finish Quiz" : "Next Question"}
              <span><ArrowRightIcon size={14} /></span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="inner-page">
      <section className="page-intro-row">
        <div>
          <span className="page-eyebrow">{mode === "viva" ? "VIVA PRACTICE" : "PRACTICE CENTER"}</span>
          <h2>{mode === "viva" ? "Practice your spoken answers" : "Mock viva and quiz practice"}</h2>
          <p>{mode === "viva" ? "Choose a saved set and work through focused viva questions with answer feedback." : "Generate and save AI-backed quiz sets, then practice viva answers."}</p>
        </div>
      </section>

      {mode !== "viva" && <form id="quiz-builder" className="viva-generator-panel" onSubmit={generateSet}>
        <div className="generator-heading"><div><span className="page-eyebrow">QUIZ BUILDER</span><h3>Generate a practice set</h3></div></div>
        <div className="generator-grid">
          <label>Subject<input required value={generator.subject} onChange={(event) => setGenerator((prev) => ({ ...prev, subject: event.target.value }))} placeholder="e.g. Biology" /></label>
          <label>Topic<input required value={generator.topic} onChange={(event) => setGenerator((prev) => ({ ...prev, topic: event.target.value }))} placeholder="e.g. Cell division" /></label>
          <label>Difficulty<select value={generator.difficulty} onChange={(event) => setGenerator((prev) => ({ ...prev, difficulty: event.target.value }))}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
          <label>Questions<select value={generator.questionCount} onChange={(event) => setGenerator((prev) => ({ ...prev, questionCount: Number(event.target.value) }))}><option value={5}>5 questions</option><option value={10}>10 questions</option><option value={15}>15 questions</option></select></label>
          <label>Language<select value={generator.language} onChange={(event) => setGenerator((prev) => ({ ...prev, language: event.target.value }))}><option>English</option><option>Simple English</option><option>Urdu</option><option>Roman Urdu</option></select></label>
        </div>
        {generatorError && <p role="alert" className="form-error">{generatorError}</p>}
        <div className="generator-actions"><button type="submit" className="primary-button" disabled={isGenerating}>{isGenerating ? "Generating…" : "Generate and save set"}</button></div>
      </form>}

      {mode === "viva" && <div className="viva-center-link"><span>Need a new question set?</span><Link className="secondary-button" to="/quizzes#quiz-builder">Create it in Quiz Center</Link></div>}

      {mode !== "viva" && <section className="quiz-feature-card">
        <div className="quiz-feature-content">
          <span className="quiz-feature-badge">AI POWERED</span>
          <h3>{selectedSet ? selectedSet.subject : "No practice set yet"}</h3>
          <p>
            {selectedSet
              ? `Practice ${selectedSet.questions.length} viva questions for ${selectedSet.topic}.`
              : "Create a practice set below to begin."}
          </p>

          <div className="quiz-feature-meta">
            <span><PencilIcon size={12} /> {selectedSet ? selectedSet.questions.length : 0} Questions</span>
            <span><TrendingIcon size={12} /> {selectedSet ? selectedSet.difficulty : "Ready"}</span>
            <span><SparkIcon size={12} /> {selectedSet ? selectedSet.language : "English"}</span>
          </div>

          <button className="primary-button" onClick={() => selectedSet ? startQuiz(selectedSet) : document.getElementById("quiz-builder")?.scrollIntoView({ behavior: "smooth" })}>
            {selectedSet ? "Start Mock Viva" : "Generate Practice Set"}
          </button>
        </div>

        <div className="quiz-feature-art">
          <div className="quiz-art-circle"><SparkIcon size={42} /></div>
          <span><CheckIcon size={14} /></span>
          <span><TrendingIcon size={14} /></span>
          <span><SparkIcon size={14} /></span>
        </div>
      </section>}

      <section className="quiz-section-heading">
        <span className="page-eyebrow">AVAILABLE SETS</span>
        <h3>{mode === "viva" ? "Choose a practice set" : "Recent practice material"}</h3>
      </section>

      <section className="quiz-cards-grid">
        {generatedSets.length === 0 ? (
          <div className="empty-state wide-empty">
            <div><SparkIcon size={18} /></div>
            <h3>No generated sets yet</h3>
            <p>{mode === "viva" ? "Create a set in Quiz Center, then come back here to practice." : "Generate your first set above. Saved sets will appear here."}</p>
            {mode === "viva" && <Link className="primary-button" to="/quizzes#quiz-builder">Open Quiz Center</Link>}
          </div>
        ) : (
          generatedSets.slice(0, mode === "viva" ? 50 : 3).map((set) => (
            <div className="practice-quiz-card" key={set.id}>
              <div className="practice-quiz-icon purple">{set.subject.slice(0, 2).toUpperCase()}</div>
              <h3>{set.subject}</h3>
              <p>{set.topic}</p>

              <div className="practice-quiz-bottom">
                <span>{set.questions.length} questions</span>
                <button onClick={() => startQuiz(set)}>Open</button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default Quizzes;
