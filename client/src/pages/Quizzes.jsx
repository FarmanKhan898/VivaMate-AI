import { useEffect, useMemo, useState } from "react";

import {
  ArrowRightIcon,
  CheckIcon,
  PencilIcon,
  SparkIcon,
  TrendingIcon,
} from "../components/Icons";
import { evaluateAnswer } from "../utils/vivaData";
import { readStoredJSON } from "../utils/session";

function Quizzes() {
  const [generatedSets, setGeneratedSets] = useState(() => {
    try {
      return readStoredJSON("vivaMateGeneratedSets", []);
    } catch {
      return [];
    }
  });

  const [selectedSetId, setSelectedSetId] = useState(() => {
    try {
      const latest = localStorage.getItem("vivaMateLatestSet");
      return latest ? JSON.parse(latest).id : null;
    } catch {
      return null;
    }
  });

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [submittedAnswers, setSubmittedAnswers] = useState([]);
  const [sessionResults, setSessionResults] = useState([]);
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);

  useEffect(() => {
    try {
      const savedSets = JSON.parse(localStorage.getItem("vivaMateGeneratedSets") || "[]");
      setGeneratedSets(savedSets);

      const latest = localStorage.getItem("vivaMateLatestSet");
      if (latest) {
        setSelectedSetId(JSON.parse(latest).id);
      }
    } catch {
      // Ignore storage parsing errors.
    }
  }, []);

  const selectedSet = useMemo(
    () => generatedSets.find((set) => set.id === selectedSetId) || generatedSets[0] || null,
    [generatedSets, selectedSetId]
  );

  const computeScore = (answersList = submittedAnswers) => {
    if (!selectedSet) return 0;

    const score = answersList.reduce((total, entry) => {
      const question = selectedSet.questions[entry.questionIndex];
      if (!question) return total;

      return total + evaluateAnswer(question, entry.answer).score;
    }, 0);

    return Math.round(score / Math.max(answersList.length, 1));
  };

  const saveHistory = (score) => {
    const history = readStoredJSON("vivaMateHistory", []);
    const entry = {
      id: Date.now(),
      date: new Date().toISOString(),
      subject: selectedSet?.subject || "General Topic",
      score,
      activityType: "Mock Viva",
    };

    localStorage.setItem("vivaMateHistory", JSON.stringify([entry, ...history].slice(0, 8)));
  };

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

  const nextQuestion = () => {
    if (!selectedAnswer.trim()) {
      window.alert("Please select or type an answer first.");
      return;
    }

    const evaluation = evaluateAnswer(selectedSet.questions[currentQuestion], selectedAnswer);
    const nextAnswers = [...submittedAnswers, { questionIndex: currentQuestion, answer: selectedAnswer }];
    const nextResults = [...sessionResults, { questionIndex: currentQuestion, score: evaluation.score, feedback: evaluation.feedback }];
    const isLastQuestion = currentQuestion === (selectedSet?.questions?.length || 1) - 1;

    setAnswerFeedback(evaluation);
    setSessionResults(nextResults);
    setSubmittedAnswers(nextAnswers);

    if (isLastQuestion) {
      const score = computeScore(nextAnswers);
      saveHistory(score);
      setQuizFinished(true);
      return;
    }

    setCurrentQuestion((previous) => previous + 1);
    setSelectedAnswer("");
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
      const score = computeScore(submittedAnswers);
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
              />
            </label>
          </div>

          <div className="quiz-option-list">
            {question.mcq.map((option) => (
              <button
                key={option}
                type="button"
                className={`quiz-option ${selectedAnswer === option ? "selected" : ""}`}
                onClick={() => setSelectedAnswer(option)}
              >
                <span className="option-letter">{String.fromCharCode(65 + question.mcq.indexOf(option))}</span>
                {option}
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
            <button className="primary-button" onClick={nextQuestion}>
              {currentQuestion === selectedSet.questions.length - 1 ? "Finish Viva" : "Next Question"}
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
          <span className="page-eyebrow">PRACTICE CENTER</span>
          <h2>Mock viva and quiz practice</h2>
          <p>Generate AI-backed viva questions and train for interviews and oral exams.</p>
        </div>
      </section>

      <section className="quiz-feature-card">
        <div className="quiz-feature-content">
          <span className="quiz-feature-badge">AI POWERED</span>
          <h3>{selectedSet ? selectedSet.subject : "No practice set yet"}</h3>
          <p>
            {selectedSet
              ? `Practice ${selectedSet.questions.length} viva questions for ${selectedSet.topic}.`
              : "Create a subject and generate questions from the Subjects page to begin."}
          </p>

          <div className="quiz-feature-meta">
            <span><PencilIcon size={12} /> {selectedSet ? selectedSet.questions.length : 0} Questions</span>
            <span><TrendingIcon size={12} /> {selectedSet ? selectedSet.difficulty : "Ready"}</span>
            <span><SparkIcon size={12} /> {selectedSet ? selectedSet.language : "English"}</span>
          </div>

          <button className="primary-button" onClick={() => startQuiz(selectedSet)} disabled={!selectedSet}>
            {selectedSet ? "Start Mock Viva" : "Generate Practice Set"}
          </button>
        </div>

        <div className="quiz-feature-art">
          <div className="quiz-art-circle"><SparkIcon size={42} /></div>
          <span><CheckIcon size={14} /></span>
          <span><TrendingIcon size={14} /></span>
          <span><SparkIcon size={14} /></span>
        </div>
      </section>

      <section className="quiz-section-heading">
        <span className="page-eyebrow">AVAILABLE SETS</span>
        <h3>Recent practice material</h3>
      </section>

      <section className="quiz-cards-grid">
        {generatedSets.length === 0 ? (
          <div className="empty-state wide-empty">
            <div><SparkIcon size={18} /></div>
            <h3>No generated sets yet</h3>
            <p>Go to the Subjects page and create your first viva set.</p>
          </div>
        ) : (
          generatedSets.slice(0, 3).map((set) => (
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
