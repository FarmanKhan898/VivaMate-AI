import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api";

import { readStoredJSON } from "../utils/session";

function Quizzes() {
  const location = useLocation();
  const courseTarget = location.state?.course || null;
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
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [questionCount, setQuestionCount] = useState(5);
  const [difficultySelection, setDifficultySelection] = useState(() => ({ courseName: courseTarget?.name, difficulty: courseTarget?.level === "Hard" ? "Hard" : "Easy" }));
  const questionDifficulty = difficultySelection.courseName === courseTarget?.name
    ? difficultySelection.difficulty
    : courseTarget?.level === "Hard" ? "Hard" : "Easy";
  const [isPreparingQuiz, setIsPreparingQuiz] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [submittedAnswers, setSubmittedAnswers] = useState([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [isGeneratingSet, setIsGeneratingSet] = useState(false);

  useEffect(() => {
    let active = true;
    api.getPracticeSets().then(({ sets }) => {
      if (!active) return;
      setGeneratedSets(sets);
      const latest = localStorage.getItem("vivaMateLatestSet");
      if (courseTarget?.name) {
        const targetSet = sets.find((set) => set.subject?.trim().toLowerCase() === courseTarget.name.trim().toLowerCase() && (questionDifficulty === "Hard" ? set.difficulty === "Hard" : ["Easy", "Beginner"].includes(set.difficulty)));
        setSelectedSetId(targetSet?.id || null);
      }
      else if (latest) { try { setSelectedSetId(JSON.parse(latest).id); } catch { setSelectedSetId(sets[0]?.id || null); } }
      else setSelectedSetId(sets[0]?.id || null);
    }).catch(() => {
      let fallbackSets = [];
      try { fallbackSets = JSON.parse(localStorage.getItem("vivaMateGeneratedSets") || "[]"); } catch { fallbackSets = []; }
      setGeneratedSets(fallbackSets);
      if (courseTarget?.name) {
        const targetSet = fallbackSets.find((set) => set.subject?.trim().toLowerCase() === courseTarget.name.trim().toLowerCase() && (questionDifficulty === "Hard" ? set.difficulty === "Hard" : ["Easy", "Beginner"].includes(set.difficulty)));
        setSelectedSetId(targetSet?.id || null);
      }
    });
    return () => { active = false; };
  }, [courseTarget?.name, courseTarget?.level, questionDifficulty]);

  const selectedSet = useMemo(
    () => (courseTarget ? generatedSets.find((set) => set.id === selectedSetId && set.subject?.trim().toLowerCase() === courseTarget.name.trim().toLowerCase() && (questionDifficulty === "Hard" ? set.difficulty === "Hard" : ["Easy", "Beginner"].includes(set.difficulty))) || null : null),
    [generatedSets, selectedSetId, courseTarget, questionDifficulty]
  );

  const visibleSets = courseTarget
    ? generatedSets.filter((set) => set.subject?.trim().toLowerCase() === courseTarget.name.trim().toLowerCase() && (questionDifficulty === "Hard" ? set.difficulty === "Hard" : ["Easy", "Beginner"].includes(set.difficulty)))
    : [];

  const createPracticeSet = async () => {
    if (!courseTarget?.name) {
      window.alert("Open this page with Start Quiz from a course card first.");
      return;
    }
    setIsGeneratingSet(true);
    try {
      const sameSubjectSets = generatedSets.filter((set) => set.subject?.trim().toLowerCase() === courseTarget.name.trim().toLowerCase()).slice(0, 3);
      const avoidQuestions = sameSubjectSets.flatMap((set) => (set.questions || []).map((question) => question.question)).filter(Boolean);
      const avoidOptionSets = sameSubjectSets.flatMap((set) => (set.questions || []).filter((question) => Array.isArray(question.mcq) && question.mcq.length === 4).map((question) => question.mcq)).slice(0, 80);
      const { set } = await api.generateVivaQuestions({
        subject: courseTarget.name,
        topic: courseTarget.description?.trim() || courseTarget.name,
        difficulty: questionDifficulty,
        language: "English",
        questionCount,
        avoidQuestions: [...new Set(avoidQuestions)].slice(0, 80),
        avoidOptionSets,
      });
      const { set: savedSet } = await api.savePracticeSet(set);
      setGeneratedSets((current) => [savedSet, ...current.filter((item) => item.id !== savedSet.id)].slice(0, 30));
      setSelectedSetId(savedSet.id);
      localStorage.setItem("vivaMateLatestSet", JSON.stringify(savedSet));
      localStorage.setItem("vivaMateGeneratedSets", JSON.stringify([savedSet, ...generatedSets.filter((item) => item.id !== savedSet.id)].slice(0, 30)));
    } catch (error) {
      window.alert(error.message || "Could not create the MCQ set.");
    } finally {
      setIsGeneratingSet(false);
    }
  };

  const getCorrectCount = (answersList = submittedAnswers) => answersList.filter((entry) => entry.isCorrect).length;
  const computeScore = (answersList = submittedAnswers) => Math.round((getCorrectCount(answersList) / Math.max(quizQuestions.length, 1)) * 100);

  const saveHistory = (score, answers) => api.saveQuizHistory({
      subject: selectedSet?.subject || "General Topic",
      score,
      activityType: "Quiz",
      answers: answers.map((entry) => ({ question: quizQuestions[entry.questionIndex]?.question || '', answer: entry.answer, score: entry.isCorrect ? 100 : 0 })),
    });

  const startQuiz = async (set = selectedSet, count = questionCount) => {
    if (!set) {
      window.alert("Create an AI-generated study set first from the Subjects page.");
      return;
    }

    let quizSet = set;
    let availableQuestions = (quizSet.questions || []).filter((question) => Array.isArray(question.mcq) && question.mcq.length === 4 && question.mcq.includes(question.correctMcq));
    if (availableQuestions.length < count) {
      setIsPreparingQuiz(true);
      try {
        const sameSubjectSets = generatedSets.filter((item) => item.subject?.trim().toLowerCase() === quizSet.subject?.trim().toLowerCase()).slice(0, 3);
        const avoidQuestions = [...new Set(sameSubjectSets.flatMap((item) => (item.questions || []).map((question) => question.question)).filter(Boolean))].slice(0, 80);
        const { set: generated } = await api.generateVivaQuestions({
          subject: quizSet.subject,
          topic: quizSet.topic,
          difficulty: courseTarget ? questionDifficulty : quizSet.difficulty === "Easy" ? "Beginner" : quizSet.difficulty,
          language: quizSet.language || "English",
          questionCount: count,
          avoidQuestions,
          avoidOptionSets: sameSubjectSets.flatMap((item) => (item.questions || []).filter((itemQuestion) => Array.isArray(itemQuestion.mcq) && itemQuestion.mcq.length === 4).map((itemQuestion) => itemQuestion.mcq)).slice(0, 30),
        });
        if (!Array.isArray(generated.questions) || generated.questions.length < count) {
          throw new Error(`The backend returned fewer than ${count} MCQs. Restart the backend and try again.`);
        }
        const { set: savedSet } = await api.savePracticeSet(generated);
        quizSet = savedSet;
        availableQuestions = savedSet.questions || [];
        setGeneratedSets((current) => [savedSet, ...current.filter((item) => item.id !== savedSet.id)].slice(0, 30));
        setSelectedSetId(savedSet.id);
        localStorage.setItem("vivaMateLatestSet", JSON.stringify(savedSet));
      } catch (error) {
        window.alert(error.message || "Could not prepare this quiz. Please try again.");
        return;
      } finally {
        setIsPreparingQuiz(false);
      }
    }
    const shuffled = [...availableQuestions];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }

    setCurrentQuestion(0);
    setQuizQuestions(shuffled.slice(0, count));
    setSelectedAnswer("");
    setSubmittedAnswers([]);
    setQuizFinished(false);
    setQuizStarted(true);
    setSelectedSetId(quizSet.id);
    setAnswerRevealed(false);
  };

  const nextQuestion = async () => {
    const question = quizQuestions[currentQuestion];
    if (!question) {
      window.alert("This practice set has no question at the current position. Return to Quizzes and open the set again.");
      resetQuiz();
      return;
    }
    if (!selectedAnswer.trim()) {
      window.alert("Choose one of the answer options first.");
      return;
    }

    if (!answerRevealed) {
      setAnswerRevealed(true);
      return;
    }

    const nextAnswers = [...submittedAnswers, { questionIndex: currentQuestion, answer: selectedAnswer, isCorrect: selectedAnswer === question.correctMcq }];
    const isLastQuestion = currentQuestion === quizQuestions.length - 1;

    if (isLastQuestion) {
      const score = computeScore(nextAnswers);
      try { await saveHistory(score, nextAnswers); }
      catch (error) { window.alert(`Quiz finished, but the result could not be saved: ${error.message}`); }
      setSubmittedAnswers(nextAnswers);
      setQuizFinished(true);
      return;
    }

    setSubmittedAnswers(nextAnswers);
    setCurrentQuestion((previous) => previous + 1);
    setSelectedAnswer("");
    setAnswerRevealed(false);
  };

  const resetQuiz = () => {
    setCurrentQuestion(0);
    setQuizQuestions([]);
    setSelectedAnswer("");
    setSubmittedAnswers([]);
    setQuizFinished(false);
    setQuizStarted(false);
    setAnswerRevealed(false);
  };

  if (quizStarted && selectedSet) {
    const question = quizQuestions[currentQuestion];

    if (quizFinished) {
      const score = computeScore(submittedAnswers);
      const correctCount = getCorrectCount(submittedAnswers);
      const totalQuestions = quizQuestions.length;
      const remark = score === 100 ? "Outstanding! You answered every question correctly." : score >= 80 ? "Excellent work! You have a strong grasp of this topic." : score >= 60 ? "Good progress. Review the questions you missed to strengthen your understanding." : score >= 40 ? "You’re building your understanding. Review the topic and try another round." : "Keep practising. Revisit the key concepts, then try the quiz again.";

      return (
        <div className="inner-page">
          <section className="quiz-result-card">
            <div className="result-icon">✦</div>
            <span className="page-eyebrow">QUIZ COMPLETED</span>
            <h2>{score >= 80 ? "Great work!" : "Quiz review"}</h2>
            <p>You completed the {selectedSet.subject} MCQ viva practice set.</p>

            <div className="result-score">
              <strong>{score}%</strong>
              <span>{correctCount} of {totalQuestions} marks · {correctCount} correct · {totalQuestions - correctCount} wrong</span>
            </div>
            <p className="quiz-result-remark">{remark}</p>

            <div className="result-actions">
              <button className="primary-button" onClick={() => startQuiz(selectedSet, quizQuestions.length)}>
                Try This Round Again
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
            <span className="page-eyebrow">ACTIVE MCQ VIVA</span>
            <h2>{selectedSet.subject}</h2>
          </div>

          <button className="secondary-button" onClick={resetQuiz}>Exit Quiz</button>
        </section>

        <section className="quiz-question-card">
          <div className="quiz-progress-header">
            <span>
              Question {currentQuestion + 1} of {quizQuestions.length}
            </span>
            <strong>
              {Math.round(((currentQuestion + 1) / quizQuestions.length) * 100)}%
            </strong>
          </div>

          <div className="quiz-progress-bar">
            <span style={{ width: `${((currentQuestion + 1) / quizQuestions.length) * 100}%` }} />
          </div>

          <h3>{question.question}</h3>

          <div className="quiz-option-list">
            {question.mcq.map((option) => (
              <button
                key={option}
                type="button"
                className={`quiz-option ${selectedAnswer === option ? "selected" : ""} ${answerRevealed && option === question.correctMcq ? "correct" : ""} ${answerRevealed && selectedAnswer === option && option !== question.correctMcq ? "incorrect" : ""}`}
                onClick={() => setSelectedAnswer(option)}
                disabled={answerRevealed}
              >
                <span className="option-letter">{String.fromCharCode(65 + question.mcq.indexOf(option))}</span>
                {option}
                {answerRevealed && option === question.correctMcq && <span className="option-check">✓ Correct</span>}
              </button>
            ))}
          </div>
          {answerRevealed && <p className={`quiz-answer-feedback ${selectedAnswer === question.correctMcq ? "is-correct" : "is-incorrect"}`}>{selectedAnswer === question.correctMcq ? "Correct answer!" : `Not quite. The correct answer is: ${question.correctMcq}`}</p>}

          <div className="quiz-question-footer">
            <span>{answerRevealed ? "Review the highlighted answer before continuing." : "Select the best answer, then check it."}</span>
            <button className="primary-button" onClick={nextQuestion}>
              {!answerRevealed ? "Check Answer" : currentQuestion === quizQuestions.length - 1 ? "Finish Quiz" : "Next Question"}
              <span>→</span>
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
            <h2>MCQ viva practice</h2>
            <p>Choose a 5- or 10-question round before you start. Every practice set contains multiple-choice questions.</p>
        </div>
      </section>

      <section className="quiz-feature-card">
        <div className="quiz-feature-content">
          <span className="quiz-feature-badge">AI POWERED</span>
          <h3>{selectedSet ? selectedSet.subject : courseTarget ? courseTarget.name : "No practice set yet"}</h3>
          <p>
            {selectedSet
              ? `Practice ${selectedSet.questions.length} MCQs for ${selectedSet.topic}.`
              : isGeneratingSet
                ? `Preparing ${courseTarget?.level === "Hard" ? "Hard" : "Easy"} MCQs for ${courseTarget?.name || "your course"}…`
                : "Choose Start Quiz on a course card in My Courses to begin."}
          </p>

          <div className="quiz-feature-meta">
            <span>✎ {selectedSet ? selectedSet.questions.length : 0} MCQs</span>
              <span>◷ {selectedSet ? (["Easy", "Beginner"].includes(selectedSet.difficulty) ? "Easy" : selectedSet.difficulty) : courseTarget ? (courseTarget.level === "Hard" ? "Hard" : "Easy") : "Ready"}</span>
            <span>✦ {selectedSet ? selectedSet.language : "English"}</span>
          </div>

          <div className="quiz-count-picker" role="group" aria-label="Choose number of MCQs">
            {courseTarget && <>
              <span>Question difficulty</span>
              {["Easy", "Hard"].map((difficulty) => (
                <button
                  key={difficulty}
                  type="button"
                  className={questionDifficulty === difficulty ? "active" : ""}
                  aria-pressed={questionDifficulty === difficulty}
                  disabled={isGeneratingSet || isPreparingQuiz}
                  onClick={() => {
                    setDifficultySelection({ courseName: courseTarget.name, difficulty });
                    const matchingSet = generatedSets.find((set) => set.subject?.trim().toLowerCase() === courseTarget.name.trim().toLowerCase() && (difficulty === "Hard" ? set.difficulty === "Hard" : ["Easy", "Beginner"].includes(set.difficulty)));
                    setSelectedSetId(matchingSet?.id || null);
                  }}
                >
                  {difficulty}
                </button>
              ))}
            </>}
            <span>Questions in this round</span>
            {[5, 10].map((count) => {
              const disabled = !courseTarget || isPreparingQuiz || isGeneratingSet;
              return (
                <button
                  key={count}
                  type="button"
                  className={questionCount === count ? "active" : ""}
                  aria-pressed={questionCount === count}
                  disabled={disabled}
                  onClick={() => setQuestionCount(count)}
                >
                  {count} MCQs
                </button>
              );
            })}
          </div>
          {selectedSet && questionCount === 10 && selectedSet.questions.length < 10 && <small className="quiz-count-note" aria-live="polite">10 MCQs selected. Start the quiz to prepare a fresh 10-question set for this subject and difficulty.</small>}

          <button
            className="primary-button"
            onClick={() => selectedSet ? startQuiz(selectedSet) : courseTarget ? createPracticeSet() : undefined}
            disabled={isPreparingQuiz || isGeneratingSet || (!selectedSet && !courseTarget)}
          >
            {isPreparingQuiz ? "Preparing MCQs…" : isGeneratingSet ? `Generating ${questionCount} ${questionDifficulty} MCQs…` : selectedSet ? `Start ${questionCount}-Question Quiz` : courseTarget ? `Generate ${questionCount} ${questionDifficulty} MCQs` : "Choose a Course"}
          </button>
        </div>

        <div className="quiz-feature-art">
          <div className="quiz-art-circle">✦</div>
          <span>✓</span>
          <span>✧</span>
          <span>◈</span>
        </div>
      </section>

      <section className="quiz-section-heading">
        <span className="page-eyebrow">AVAILABLE SETS</span>
        <h3>Recent practice material</h3>
      </section>

      <section className="quiz-cards-grid">
        {visibleSets.length === 0 ? (
          <div className="empty-state wide-empty">
            <div>✦</div>
            <h3>No generated sets yet</h3>
            <p>{courseTarget ? "This course has no practice set yet. Use the button above to prepare its MCQs." : "Open My Courses and choose Start Quiz on the course you want to practise."}</p>
          </div>
        ) : (
          visibleSets.slice(0, 3).map((set) => (
            <div className="practice-quiz-card" key={set.id}>
              <div className="practice-quiz-icon purple">{set.subject.slice(0, 2).toUpperCase()}</div>
              <h3>{set.subject}</h3>
              <p>{set.topic}</p>

              <div className="practice-quiz-bottom">
                <span>{set.questions.length} MCQs · {set.difficulty === "Easy" ? "Beginner" : set.difficulty}</span>
                <button type="button" onClick={() => { setSelectedSetId(set.id); document.querySelector(".quiz-feature-card")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Choose Set</button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default Quizzes;
