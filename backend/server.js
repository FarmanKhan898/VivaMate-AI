import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';

import { connectDB } from './config/db.js';
import { authMiddleware } from './middleware/auth.js';
import QuizAttempt from './models/QuizAttempt.js';
import PracticeSet from './models/PracticeSet.js';
import Subject from './models/Subject.js';
import Task from './models/Task.js';
import User from './models/User.js';
import { generateToken } from './utils/jwt.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const documentUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: (_req, file, callback) => callback(null, /\.pdf$/i.test(file.originalname)) });
const aiUsage = new Map();

function aiRateLimit(req, res, next) {
  const now = Date.now();
  const windowMs = 60_000;
  const entry = aiUsage.get(req.user.id) || { start: now, count: 0 };
  if (now - entry.start >= windowMs) { entry.start = now; entry.count = 0; }
  if (entry.count >= 10) return res.status(429).json({ message: 'AI request limit reached. Please wait a minute and try again.' });
  entry.count += 1;
  aiUsage.set(req.user.id, entry);
  next();
}

async function callOpenRouter(messages, { json = false, maxTokens, reasoningEffort = 'low', model, models } = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw Object.assign(new Error('Add OPENROUTER_API_KEY to backend/.env to enable live AI.'), { status: 503 });
  // OpenRouter's `models` fallback stops when a provider returns HTTP 200, even
  // when that provider's message content is empty. Select models individually
  // so empty or failed free-model responses can fall through to the next one.
  const candidates = [...new Set((models?.length ? models : [model || process.env.OPENROUTER_MODEL || 'openrouter/free']).filter(Boolean))];
  let lastError;
  const fallbackCandidate = candidates.find((candidate) => candidate !== candidates[0]);
  for (let attempt = 0; attempt < (fallbackCandidate ? 2 : 1); attempt += 1) {
    const candidate = attempt === 0 ? candidates[0] : fallbackCandidate;
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'HTTP-Referer': 'http://localhost:5173', 'X-Title': 'VivaMate AI' },
        body: JSON.stringify({ ...(attempt === 0 && candidates.length > 1 ? { models: candidates } : { model: candidate }), messages, ...(maxTokens ? { max_tokens: maxTokens } : {}), ...(reasoningEffort ? { reasoning: { effort: reasoningEffort } } : {}), ...(json ? { response_format: { type: 'json_object' } } : {}) }),
        signal: AbortSignal.timeout(18000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const rawProviderMessage = data.error?.metadata?.raw;
        const detail = typeof rawProviderMessage === 'string' && rawProviderMessage.trim() ? rawProviderMessage.trim() : data.error?.message;
        const rateLimited = response.status === 429 || data.error?.code === 429 || /rate.?limit|temporarily unavailable|try again shortly/i.test(detail || '');
        lastError = Object.assign(new Error(rateLimited ? 'The free AI provider is temporarily busy. Wait about a minute and try again.' : detail || `${candidate} could not complete the request.`), { status: rateLimited ? 429 : 502 });
        continue;
      }
      const content = data.choices?.[0]?.message?.content;
      const text = typeof content === 'string' ? content : Array.isArray(content) ? content.map((part) => typeof part === 'string' ? part : part?.text || '').join('') : '';
      if (text.trim()) return text;
      lastError = Object.assign(new Error(`${data.model || candidate} returned an empty response.`), { status: 502 });
    } catch (error) {
      lastError = Object.assign(new Error(error.name === 'TimeoutError' ? `${candidate} took too long to respond.` : error.message || `${candidate} could not complete the request.`), { status: 502 });
    }
  }
  throw Object.assign(new Error(`All available free AI models failed to return usable text. ${lastError?.message || 'Please try again in a moment.'}`), { status: lastError?.status || 502 });
}

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function serverError(res, message, error) {
  console.error(message, error);
  return res.status(500).json({ message });
}

function requireDatabase(res) {
  if (mongoose.connection.readyState === 1) return false;
  res.status(503).json({ message: 'The database is unavailable. Check the backend connection to MongoDB Atlas and try again.' });
  return true;
}

function isDatabaseConnectionError(error) {
  return mongoose.connection.readyState !== 1 || /MongoNetwork|MongoServerSelection|ECONN|ETIMEDOUT/i.test(error?.name || '') || /MongoNetwork|MongoServerSelection|ECONN|ETIMEDOUT/i.test(error?.message || '');
}

function isDuplicateKey(error) {
  return error?.code === 11000;
}

app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    ok: connected,
    database: connected ? 'connected' : 'disconnected',
    message: connected ? 'VivaMate API and database are ready.' : 'MongoDB is not connected.',
  });
});

app.get('/api/documents', authMiddleware, async (req, res) => {
  try {
    const files = await mongoose.connection.db.collection('documents.files').find({ 'metadata.userId': req.user.id }).sort({ uploadDate: -1 }).toArray();
    return res.json({ documents: files.map((file) => ({ id: file._id.toString(), name: file.metadata?.title || file.filename, subject: file.metadata?.subject || '', type: file.metadata?.type || 'FILE', size: `${(file.length / (1024 * 1024)).toFixed(2)} MB`, status: 'Ready', uploadedAt: file.uploadDate?.toISOString() || new Date().toISOString() })) });
  } catch (error) { return serverError(res, 'Failed to load documents.', error); }
});

app.post('/api/documents', authMiddleware, documentUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose a PDF file under 10 MB.' });
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : '';
  if (!title) return res.status(400).json({ message: 'A document title is required.' });
  try {
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'documents' });
    const type = req.file.originalname.split('.').pop().toUpperCase();
    const filename = `${title}.${type.toLowerCase()}`;
    const stream = bucket.openUploadStream(filename, { contentType: req.file.mimetype, metadata: { userId: req.user.id, title: filename, subject, type } });
    stream.end(req.file.buffer);
    stream.on('error', (error) => { console.error('Document upload failed.', error); if (!res.headersSent) res.status(500).json({ message: 'Could not store the document.' }); });
    stream.on('finish', () => res.status(201).json({ document: { id: stream.id.toString(), name: filename, subject, type, size: `${(req.file.size / (1024 * 1024)).toFixed(2)} MB`, status: 'Ready', uploadedAt: new Date().toISOString() } }));
  } catch (error) { return serverError(res, 'Failed to store document.', error); }
});

app.get('/api/documents/:id/download', authMiddleware, async (req, res) => {
  try {
    const fileId = new mongoose.Types.ObjectId(req.params.id);
    const file = await mongoose.connection.db.collection('documents.files').findOne({ _id: fileId, 'metadata.userId': req.user.id });
    if (!file) return res.status(404).json({ message: 'Document not found.' });
    res.setHeader('Content-Type', file.contentType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.filename)}"`);
    return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'documents' }).openDownloadStream(fileId).pipe(res);
  } catch (error) { return res.status(400).json({ message: error.name === 'BSONError' ? 'Document id is invalid.' : 'Could not download document.' }); }
});

app.delete('/api/documents/:id', authMiddleware, async (req, res) => {
  try {
    const fileId = new mongoose.Types.ObjectId(req.params.id);
    const file = await mongoose.connection.db.collection('documents.files').findOne({ _id: fileId, 'metadata.userId': req.user.id });
    if (!file) return res.status(404).json({ message: 'Document not found.' });
    await new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'documents' }).delete(fileId);
    return res.status(204).end();
  } catch (error) { return res.status(400).json({ message: error.name === 'BSONError' ? 'Document id is invalid.' : 'Could not delete document.' }); }
});

app.post('/api/ai/chat', authMiddleware, aiRateLimit, async (req, res) => {
  const messages = Array.isArray(req.body.messages) ? req.body.messages.slice(-12) : [];
  if (!messages.length || messages.some((m) => !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string')) return res.status(400).json({ message: 'Provide a valid conversation.' });
  try {
    const answer = await callOpenRouter([{ role: 'system', content: 'You are VivaMate, a helpful academic study assistant. Answer the student clearly and accurately. Explain concepts, help with study planning, and say when you are uncertain.' }, ...messages]);
    return res.json({ answer });
  } catch (error) { return res.status(error.status || 502).json({ message: error.message }); }
});

app.post('/api/ai/study-material', authMiddleware, aiRateLimit, async (req, res) => {
  const { sourceText } = req.body || {};
  if (typeof sourceText !== 'string' || !sourceText.trim()) return res.status(400).json({ message: 'Upload a PDF or paste study notes before generating.' });
  if (sourceText.length > 20000) return res.status(413).json({ message: 'The extracted text is too long. Use a shorter document or paste a smaller excerpt.' });
  try {
    const systemPrompt = 'You are an experienced academic tutor. Infer the subject and key concepts from the supplied study material; do not ask for a subject or topic field. Use only reliable, standard academic knowledge relevant to the source. Return valid JSON with exactly these top-level fields: summary (2-3 clear paragraphs as one string), keyPoints (5-7 concise distinct factual strings), and mcqs (exactly 5 objects with question, options of exactly four distinct strings, and answer matching exactly one option). Each MCQ must have one correct answer and three clearly incorrect distractors. Do not include explanations, citations, viva prompts, flashcards, or any other fields. Keep everything specific to the uploaded or pasted material and do not repeat the same fact in multiple sections.';
    const userPrompt = `Create a concise study pack from this source material.\n\n${sourceText.trim()}`;
    const parseMaterial = (content) => {
      const normalized = String(content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      const start = normalized.indexOf('{');
      const end = normalized.lastIndexOf('}');
      if (start < 0 || end < start) return null;
      try { return JSON.parse(normalized.slice(start, end + 1)); } catch { return null; }
    };
    const isTextList = (value, minimum) => Array.isArray(value) && value.length >= minimum && value.every((item) => typeof item === 'string' && item.trim());
    const isValidMaterial = (material) => {
      const validMcqs = Array.isArray(material?.mcqs) && material.mcqs.length === 5 && material.mcqs.every((item) => typeof item.question === 'string' && item.question.trim() && Array.isArray(item.options) && item.options.length === 4 && item.options.every((option) => typeof option === 'string' && option.trim()) && new Set(item.options.map((option) => option.trim().toLowerCase())).size === 4 && item.options.includes(item.answer));
      return typeof material?.summary === 'string' && material.summary.trim().length >= 80 && isTextList(material.keyPoints, 5) && validMcqs;
    };
    const makeRequest = (retry = false) => callOpenRouter([
      { role: 'system', content: retry ? `Return exactly one valid JSON object and no text outside it. Include only the three required fields and the exact requested item counts. ${systemPrompt}` : systemPrompt },
      { role: 'user', content: `${userPrompt}${retry ? '\n\nYour previous attempt was unusable. Generate a complete new response, strictly following the JSON format and requirements.' : ''}` },
    ], { maxTokens: 4600, reasoningEffort: null, models: retry
      ? ['nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-26b-a4b-it:free']
      : [process.env.OPENROUTER_CONTENT_MODEL || 'nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free'] });
    let material = parseMaterial(await makeRequest());
    if (!isValidMaterial(material)) material = parseMaterial(await makeRequest(true));
    if (!isValidMaterial(material)) throw new Error('The AI provider returned an incomplete study pack twice. Please try again in a moment.');
    return res.json({ material: { summary: material.summary, keyPoints: material.keyPoints.slice(0, 7), mcqs: material.mcqs.map(({ question, options, answer }) => ({ question, options, answer })) } });
  } catch (error) { return res.status(error.status || 502).json({ message: error.message || 'Could not generate study material.' }); }
});

app.post('/api/ai/viva-questions', authMiddleware, aiRateLimit, async (req, res) => {
  const { subject, topic, language = 'English' } = req.body || {};
  const requestedDifficulty = req.body?.difficulty || 'Medium';
  const difficulty = requestedDifficulty;
  const questionCount = Number(req.body?.questionCount || 10);
  if (!['Easy', 'Beginner', 'Medium', 'Hard'].includes(difficulty)) return res.status(400).json({ message: 'Choose Easy, Beginner, Medium, or Hard difficulty.' });
  if (![5, 10].includes(questionCount)) return res.status(400).json({ message: 'Choose either 5 or 10 MCQs.' });
  if (![subject, topic].every((value) => typeof value === 'string' && value.trim()) || subject.length > 120 || topic.length > 180) return res.status(400).json({ message: 'Enter a subject and topic.' });
  try {
    const avoidQuestions = Array.isArray(req.body.avoidQuestions) ? req.body.avoidQuestions.filter((q) => typeof q === 'string').map((q) => q.trim()).filter(Boolean).slice(0, 80) : [];
    const avoidOptionSets = Array.isArray(req.body.avoidOptionSets) ? req.body.avoidOptionSets.filter((options) => Array.isArray(options) && options.length === 4 && options.every((option) => typeof option === 'string')).slice(0, 80) : [];
    const normalizeQuestion = (question) => String(question || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const normalizeOptionSet = (options) => options.map((option) => normalizeQuestion(option)).sort().join('|');
    const avoided = new Set(avoidQuestions.map(normalizeQuestion));
    const avoidedOptionSets = new Set(avoidOptionSets.map(normalizeOptionSet));
    const difficultyGuide = {
      Easy: 'Test foundational definitions, recognition, purpose, and simple one-step examples. Use clear language. Do not use the same concepts, question stems, or answer choices as Hard questions.',
      Beginner: 'Test definitions, recognition, purpose, and simple one-step examples. Use clear language and foundational concepts.',
      Medium: 'Test applying concepts to standard situations, interpreting results, and comparing related ideas. Avoid basic definition-only questions.',
      Hard: 'Test multi-step reasoning, edge cases, trade-offs, failure analysis, and complex scenarios. Avoid simple definitions and routine examples. Do not use the same concepts, question stems, or answer choices as Easy questions.',
    }[difficulty];
    const systemPrompt = `Create a subject-specific MCQ viva practice set. Return valid JSON only: {"questions":[{"question":"...","mcq":["...","...","...","..."],"correctMcq":"..."}]}. Return exactly ${questionCount} questions. Each question must have exactly four distinct answer options: one unambiguously correct option and three clearly incorrect distractors. No distractor may also be defensibly correct. correctMcq must exactly equal the one correct option. Do not include short-answer fields, answers, explanations, or follow-up questions. Difficulty is ${difficulty}: ${difficultyGuide} Every question in this set must be distinct and test a different concept. Do not repeat, lightly reword, or reuse the concept of any avoided question. Do not reuse a prior four-option set. Questions and answer choices generated at Easy and Hard levels must be meaningfully different.`;
    const userPrompt = `Subject: ${subject.trim()}\nTopic: ${topic.trim()}\nDifficulty: ${difficulty}\nLanguage: ${language}\nAvoid these previous questions and their concepts: ${JSON.stringify(avoidQuestions)}\nDo not reuse these prior option sets: ${JSON.stringify(avoidOptionSets)}\nCreate exactly ${questionCount} fresh, relevant MCQs with one correct option and three incorrect options each.`;
    const parseResponse = (content) => {
      if (!content.trim()) throw new Error('The selected free model returned an empty response. Please try again.');
      const normalized = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      const jsonStart = normalized.indexOf('{');
      const jsonEnd = normalized.lastIndexOf('}');
      if (jsonStart < 0 || jsonEnd < jsonStart) throw new Error('The selected free model returned an unreadable response. Please try again.');
      let parsed;
      try { parsed = JSON.parse(normalized.slice(jsonStart, jsonEnd + 1)); }
      catch { throw new Error('The selected free model returned incomplete question data. Please try again.'); }
      if (!Array.isArray(parsed.questions) || parsed.questions.length !== questionCount) throw new Error(`The AI must return exactly ${questionCount} MCQs. Please try again.`);
      const questions = parsed.questions.map((q) => ({ question: String(q.question || '').trim(), mcq: Array.isArray(q.mcq) ? q.mcq.map((option) => String(option || '').trim()) : [], correctMcq: String(q.correctMcq || '').trim() }));
      if (questions.some((q) => !q.question || q.mcq.length !== 4 || q.mcq.some((option) => !option) || new Set(q.mcq.map((option) => option.toLowerCase())).size !== 4 || !q.mcq.includes(q.correctMcq))) throw new Error('The AI returned an invalid MCQ. Please generate another set.');
      const normalizedQuestions = questions.map((q) => normalizeQuestion(q.question));
      const generatedOptionSets = questions.map((question) => normalizeOptionSet(question.mcq));
      if (new Set(normalizedQuestions).size !== questionCount || new Set(generatedOptionSets).size !== questionCount || normalizedQuestions.some((question) => avoided.has(question)) || generatedOptionSets.some((optionSet) => avoidedOptionSets.has(optionSet))) throw new Error('The AI repeated a question or answer option set. Please generate a fresh set.');
      return questions;
    };
    let questions;
    try {
      questions = parseResponse(await callOpenRouter([{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }], { maxTokens: questionCount === 5 ? 4096 : 6144, reasoningEffort: null, models: [process.env.OPENROUTER_CONTENT_MODEL || 'nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free'] }));
    } catch (firstError) {
      if (firstError.status === 429) throw firstError;
      try {
        questions = parseResponse(await callOpenRouter([{ role: 'system', content: `${systemPrompt} Your last response did not satisfy the exact count, validity, uniqueness, or avoidance rules. Carefully check every question before returning JSON. Output the complete JSON now; use concise questions and answer options so all requested questions fit.` }, { role: 'user', content: userPrompt }], { maxTokens: questionCount === 5 ? 4096 : 6144, reasoningEffort: null, models: ['nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-26b-a4b-it:free'] }));
      } catch (retryError) {
        throw Object.assign(new Error(retryError.message || firstError.message || 'Could not generate a valid MCQ set.'), { status: retryError.status || firstError.status });
      }
    }
    return res.json({ set: { id: Date.now(), subject: subject.trim(), topic: topic.trim(), difficulty, language, createdAt: new Date().toISOString(), questions: questions.map((q, i) => ({ ...q, id: `${Date.now()}-${i}`, difficulty, type: 'mcq' })) } });
  } catch (error) {
    console.error('MCQ generation failed:', error.message, `model=${process.env.OPENROUTER_MODEL || 'openrouter/free'}`);
    return res.status(error.status || 502).json({ message: error.message || 'Could not generate questions. Please try again.' });
  }
});

app.post('/api/auth/signup', async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || name.length > 100 || !emailPattern.test(email) || password.length < 6 || password.length > 128) {
    return res.status(400).json({ message: 'Enter a valid name and email, and a password between 6 and 128 characters.' });
  }
  if (requireDatabase(res)) return;

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: passwordHash });
    return res.status(201).json({
      token: generateToken(user),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (isDuplicateKey(error)) return res.status(409).json({ message: 'An account with this email already exists.' });
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Account information is invalid.' });
    if (isDatabaseConnectionError(error)) return res.status(503).json({ message: 'The database connection was lost. Check MongoDB Atlas network access and try again.' });
    return serverError(res, 'Signup failed.', error);
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
  if (requireDatabase(res)) return;

  try {
    const user = await User.findOne({ email }).select('+password');
    const validPassword = user && await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ message: 'Email or password is incorrect.' });

    return res.json({
      token: generateToken(user),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (isDatabaseConnectionError(error)) return res.status(503).json({ message: 'The database connection was lost. Check MongoDB Atlas network access and try again.' });
    return serverError(res, 'Login failed.', error);
  }
});

app.get('/api/profile', authMiddleware, async (req, res) => {
  if (requireDatabase(res)) return;
  try {
    const user = await User.findById(req.user.id).select('name email');
    if (!user) return res.status(404).json({ message: 'Profile not found.' });
    return res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    if (isDatabaseConnectionError(error)) return res.status(503).json({ message: 'The database connection was lost. Check MongoDB Atlas network access and try again.' });
    return serverError(res, 'Failed to fetch profile.', error);
  }
});

app.get('/api/subjects', authMiddleware, async (req, res) => {
  try {
    const subjects = await Subject.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.json({ subjects: subjects.map((subject) => subject.toJSON()) });
  } catch (error) {
    return serverError(res, 'Failed to fetch subjects.', error);
  }
});

app.post('/api/subjects', authMiddleware, async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const level = req.body.level || 'Beginner';
  if (!name) return res.status(400).json({ message: 'Subject name is required.' });

  try {
    const subject = await Subject.create({ userId: req.user.id, name, description, level });
    return res.status(201).json({ subject: subject.toJSON() });
  } catch (error) {
    if (isDuplicateKey(error)) return res.status(409).json({ message: 'This subject already exists in your library.' });
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Subject information is invalid.' });
    return serverError(res, 'Failed to create subject.', error);
  }
});

app.patch('/api/subjects/:id', authMiddleware, async (req, res) => {
  const updates = {};
  for (const field of ['name', 'description', 'level']) if (field in req.body) updates[field] = req.body[field];
  try {
    const subject = await Subject.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: updates }, { new: true, runValidators: true });
    if (!subject) return res.status(404).json({ message: 'Subject not found.' });
    return res.json({ subject: subject.toJSON() });
  } catch (error) {
    if (isDuplicateKey(error)) return res.status(409).json({ message: 'A subject with this name already exists.' });
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: 'Subject information is invalid.' });
    return serverError(res, 'Failed to update subject.', error);
  }
});

app.delete('/api/subjects/:id', authMiddleware, async (req, res) => {
  try {
    const subject = await Subject.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!subject) return res.status(404).json({ message: 'Subject not found.' });
    return res.status(204).end();
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Subject id is invalid.' });
    return serverError(res, 'Failed to delete subject.', error);
  }
});

app.get('/api/tasks', authMiddleware, async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user.id }).sort({ dueDate: 1, createdAt: -1 });
    return res.json({ tasks: tasks.map((task) => ({ ...task.toJSON(), id: task.id })) });
  } catch (error) {
    return serverError(res, 'Failed to fetch tasks.', error);
  }
});

app.post('/api/tasks', authMiddleware, async (req, res) => {
  try {
    const task = await Task.create({ ...req.body, userId: req.user.id });
    return res.status(201).json({ task: { ...task.toJSON(), id: task.id } });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: 'Task information is invalid.' });
    return serverError(res, 'Failed to create task.', error);
  }
});

app.patch('/api/tasks/:id', authMiddleware, async (req, res) => {
  const allowedFields = ['title', 'course', 'description', 'dueDate', 'priority', 'status'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)));
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    return res.json({ task: { ...task.toJSON(), id: task.id } });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: 'Task update is invalid.' });
    return serverError(res, 'Failed to update task.', error);
  }
});

app.delete('/api/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    return res.status(204).end();
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Task id is invalid.' });
    return serverError(res, 'Failed to delete task.', error);
  }
});

app.get('/api/quiz-history', authMiddleware, async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({ userId: req.user.id }).sort({ completedAt: -1 }).limit(100);
    return res.json({ history: attempts.map((attempt) => ({ ...attempt.toJSON(), id: attempt.id, date: attempt.completedAt })) });
  } catch (error) {
    return serverError(res, 'Failed to fetch quiz history.', error);
  }
});

app.get('/api/practice-sets', authMiddleware, async (req, res) => {
  try {
    const sets = await PracticeSet.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(30);
    return res.json({ sets: sets.map((set) => set.toJSON()) });
  } catch (error) { return serverError(res, 'Failed to load practice sets.', error); }
});

app.post('/api/practice-sets', authMiddleware, async (req, res) => {
  try {
    const set = await PracticeSet.create({ ...req.body, userId: req.user.id });
    return res.status(201).json({ set: set.toJSON() });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: 'Practice set is invalid.' });
    return serverError(res, 'Failed to save practice set.', error);
  }
});

app.post('/api/quiz-history', authMiddleware, async (req, res) => {
  try {
    const attempt = await QuizAttempt.create({ ...req.body, userId: req.user.id });
    return res.status(201).json({ history: { ...attempt.toJSON(), id: attempt.id, date: attempt.completedAt } });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: 'Quiz result is invalid.' });
    return serverError(res, 'Failed to save quiz result.', error);
  }
});

app.post('/api/ai/viva-questions', authMiddleware, (req, res) => {
  const subject = (req.body.subject || 'General Topics').trim() || 'General Topics';
  const topic = (req.body.topic || 'core concepts').trim() || 'core concepts';
  const difficulty = req.body.difficulty || 'Medium';
  const language = req.body.language || 'English';

  const templates = [
    {
      question: `Explain ${topic} in a clear and practical way for a viva presentation.`,
      answer: `${topic} is an important concept in ${subject}. It focuses on understanding the core idea, why it matters, and how it applies in real situations.`,
      mcq: [
        'It defines the main purpose and real-world usage of a concept',
        'It removes all practical examples from the topic',
        'It ignores the importance of the subject area',
        'It replaces technical understanding with memorization',
      ],
      correctMcq: 'It defines the main purpose and real-world usage of a concept',
    },
    {
      question: `What are the main advantages and limitations of ${topic}?`,
      answer: `The main advantages include better clarity, faster understanding, and improved problem solving. The limitations can include complexity and dependency on context.`,
      mcq: [
        'It improves clarity but may require careful trade-offs',
        'It eliminates all complexity from the topic',
        'It guarantees perfect performance in every situation',
        'It removes the need for examples and reasoning',
      ],
      correctMcq: 'It improves clarity but may require careful trade-offs',
    },
    {
      question: `Describe a real-world example where ${topic} is used effectively in ${subject}.`,
      answer: `A practical example would show how ${topic} supports a real application, such as improving design choices, guiding decisions, or solving technical challenges.`,
      mcq: [
        'By explaining the concept with a relatable scenario',
        'By removing all examples and details',
        'By focusing only on formulas without context',
        'By skipping the reasoning process',
      ],
      correctMcq: 'By explaining the concept with a relatable scenario',
    },
    {
      question: `What would you say if a professor asked you to compare ${topic} with a related concept?`,
      answer: `I would explain the similarities, differences, and when each concept is more useful, emphasizing purpose, strengths, limitations, and context of use.`,
      mcq: [
        'The purpose, context, and trade-offs across both approaches',
        'The exact word count used in the answer',
        'The amount of unrelated background information',
        'Whether the response is delivered without examples',
      ],
      correctMcq: 'The purpose, context, and trade-offs across both approaches',
    },
    {
      question: `How would you summarize ${topic} in 2–3 sentences for a viva answer?`,
      answer: `${topic} is a core concept in ${subject} that helps connect theory with practical understanding. It is important because it helps students explain the idea confidently and provide examples.`,
      mcq: [
        'A concise definition with real-world relevance',
        'Only the abstract theory without evidence',
        'A long unrelated paragraph',
        'Only one short keyword and no explanation',
      ],
      correctMcq: 'A concise definition with real-world relevance',
    },
  ];

  const set = {
    id: Date.now(),
    subject,
    topic,
    difficulty,
    language,
    createdAt: new Date().toISOString(),
    questions: templates.map((item, index) => ({
      id: `${Date.now()}-${index}`,
      question: item.question,
      answer: item.answer,
      mcq: item.mcq,
      correctMcq: item.correctMcq,
      difficulty,
      type: 'viva',
    })),
  };

  return res.status(201).json({ set });
});

app.get('/api/health-check', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  return res.status(connected ? 200 : 503).json({ ok: connected, environment: connected ? 'backend-ready' : 'database-disconnected' });
});

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => console.log(`VivaMate backend running on http://localhost:${PORT}`));
  } catch (error) {
    console.error(`Backend startup failed: ${error.message}`);
    process.exitCode = 1;
  }
}

process.on('SIGINT', async () => {
  await mongoose.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await mongoose.disconnect();
  process.exit(0);
});

startServer();
