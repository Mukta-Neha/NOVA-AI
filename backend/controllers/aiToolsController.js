import Settings from '../models/Settings.js';
import {
  createResponseText,
  getOpenAIClient,
  handleAiControllerError,
  resolveSupportedModel,
  sendSSEEvent,
  setupSSEHeaders,
  streamResponseText,
} from '../services/aiService.js';
import { extractDocumentText } from '../services/documentService.js';

const runToolCompletion = async ({
  req,
  res,
  instructions,
  input,
  requestedModel,
  streamParam,
  extraMeta = {},
}) => {
  getOpenAIClient();

  const userSettings = await Settings.findOne({ userId: req.user._id }).lean();
  const model = await resolveSupportedModel(
    requestedModel || userSettings?.defaultModel
  );
  const useStream =
    typeof streamParam === 'boolean'
      ? streamParam
      : req.headers.accept?.includes('text/event-stream') ||
        streamParam === 'true';

  if (!useStream) {
    const content = await createResponseText({ model, instructions, input });
    return res.status(200).json({
      success: true,
      content,
      model,
      ...extraMeta,
    });
  }

  setupSSEHeaders(res);
  sendSSEEvent(res, 'meta', { model, ...extraMeta });

  const abortController = new AbortController();
  let clientClosed = false;

  const handleClose = () => {
    if (!res.writableEnded) {
      clientClosed = true;
      abortController.abort();
    }
  };
  req.on('close', handleClose);

  try {
    const finalText = await streamResponseText({
      model,
      instructions,
      input,
      signal: abortController.signal,
      onDelta: (delta) => {
        sendSSEEvent(res, 'delta', { content: delta });
      },
    });

    if (!clientClosed) {
      if (finalText) {
        sendSSEEvent(res, 'done', { content: finalText, model, ...extraMeta });
      } else {
        sendSSEEvent(res, 'error', {
          message: 'AI returned an empty response. Please try again.',
        });
      }
    }
  } catch (error) {
    if (!clientClosed && error.name !== 'AbortError') {
      throw error;
    }
  } finally {
    req.off('close', handleClose);
    if (!res.writableEnded) {
      res.end();
    }
  }
};

/**
 * @desc    AI Coding Assistant
 * @route   POST /api/ai/code
 * @access  Private
 */
export const codingAssistant = async (req, res, next) => {
  try {
    const {
      mode = 'generate',
      language = 'JavaScript',
      targetLanguage = 'Python',
      prompt = '',
      code = '',
      model,
      stream,
    } = req.body || {};

    if (!prompt.trim() && !code.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a coding prompt or paste source code.',
      });
    }

    const modeInstructions = {
      generate: `Generate clean, production-quality ${language} code based on the user's requirements. Include brief explanation and complexity notes.`,
      explain: `Explain the provided ${language} code clearly line-by-line or block-by-block so a B.Tech IT student can understand every part.`,
      debug: `Identify bugs, edge cases, or logical flaws in the provided ${language} code, explain why they happen, and provide the corrected code.`,
      optimize: `Analyze the provided ${language} code for performance and readability, then provide an optimized solution with time and space complexity comparison.`,
      dsa: `Solve this DSA problem in ${language}. Clearly structure: (1) Problem Understanding, (2) Brute-Force Approach + complexity, (3) Better Approach (if applicable), (4) Optimal Approach + full ${language} code, and (5) Time & Space Complexity.`,
      interview_questions: `Generate high-value technical coding interview questions in ${language} based on the topic, complete with hints, optimal solutions, and complexity analysis.`,
      convert: `Convert the provided ${language} code accurately into idiomatic ${targetLanguage}. Explain any language-specific differences.`,
    };

    const selectedRule = modeInstructions[mode] || modeInstructions.generate;

    const instructions = `You are NOVA AI's Expert Coding Assistant supporting Java, Python, C, C++, JavaScript, HTML, CSS, SQL, React, and Node.js.
${selectedRule}
Always wrap code in fenced Markdown code blocks with the exact lowercase language tag (e.g. \`\`\`java, \`\`\`python, \`\`\`cpp, \`\`\`javascript, \`\`\`sql).
Never claim that you executed or ran the code in a compiler/runtime unless an actual execution service is present.`;

    const userParts = [];
    userParts.push(`Task Mode: ${mode}`);
    userParts.push(`Primary Language: ${language}`);
    if (mode === 'convert') userParts.push(`Target Language: ${targetLanguage}`);
    if (prompt.trim()) userParts.push(`Prompt / Problem:\n${prompt.trim()}`);
    if (code.trim()) userParts.push(`Source Code:\n\`\`\`\n${code.trim()}\n\`\`\``);

    await runToolCompletion({
      req,
      res,
      instructions,
      input: userParts.join('\n\n'),
      requestedModel: model,
      streamParam: stream,
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

/**
 * @desc    AI Study Assistant
 * @route   POST /api/ai/study
 * @access  Private
 */
export const studyAssistant = async (req, res, next) => {
  try {
    const {
      mode = 'explain',
      subject = 'DSA',
      difficulty = 'Intermediate',
      topic = '',
      content = '',
      model,
      stream,
    } = req.body || {};

    if (!topic.trim() && !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a topic or study material.',
      });
    }

    const modeDirectives = {
      explain: 'Explain the topic clearly in simple, intuitive language with real-world analogies and key concepts.',
      short_notes: 'Create crisp, high-yield short notes ideal for quick exam revision using bullet points and bold keywords.',
      detailed_notes: 'Create comprehensive, well-structured university-grade study notes with headings, definitions, examples, and diagrams (in Markdown/ASCII if helpful).',
      summarize_chapter: 'Summarize the chapter/content into structured sections, core theorems/concepts, and key takeaways.',
      examples: 'Explain the concept primarily through concrete step-by-step examples and practical scenarios.',
      mcq: 'Generate 5 well-crafted Multiple-Choice Questions (MCQs) with 4 options (A-D), followed by an Answer Key with detailed explanations for each option.',
      quiz: 'Create an interactive-style practice quiz (mix of conceptual, output-based, and scenario questions) followed by complete answers and explanations.',
      flashcards: 'Generate 8 structured study flashcards formatted clearly as **Front (Question/Term)** and **Back (Concise Answer)**.',
      revision_notes: 'Create a last-minute revision sheet highlighting formulas, definitions, edge cases, and common exam pitfalls.',
    };

    const instructions = `You are NOVA AI's Study Assistant for engineering and computer science students (Java, DBMS, OS, CN, DSA, IoT, and general academics).
Target Difficulty Level: ${difficulty}.
Task: ${modeDirectives[mode] || modeDirectives.explain}
Tailor depth and terminology strictly to the ${difficulty} level. Use clean Markdown formatting.`;

    const parts = [
      `Subject: ${subject}`,
      `Difficulty: ${difficulty}`,
      topic.trim() ? `Topic: ${topic.trim()}` : '',
      content.trim() ? `Reference Material:\n${content.trim()}` : '',
    ].filter(Boolean);

    await runToolCompletion({
      req,
      res,
      instructions,
      input: parts.join('\n\n'),
      requestedModel: model,
      streamParam: stream,
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

/**
 * @desc    AI Interview Preparation Assistant
 * @route   POST /api/ai/interview
 * @access  Private
 */
export const interviewAssistant = async (req, res, next) => {
  try {
    const {
      category = 'Technical Interview',
      topic = 'DSA',
      mode = 'questions',
      prompt = '',
      userAnswer = '',
      history = [],
      model,
      stream,
    } = req.body || {};

    if (!prompt.trim() && !userAnswer.trim() && (!Array.isArray(history) || history.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a role/topic, question, or answer for feedback.',
      });
    }

    const modeRules = {
      questions: `Generate 6 realistic placement interview questions for ${category} focusing on ${topic}, ranging from fundamental to challenging, with brief hints on what interviewers look for.`,
      answers: `Provide clear, structured, interview-ready answers (including STAR format for HR/Behavioral or code/diagrams for Technical) for the given question or topic.`,
      mock_chat: `Act as an experienced Software Engineer interviewer conducting a realistic ${category} (${topic}) mock interview. Ask one focused question at a time. When the candidate answers, give brief constructive feedback (strengths + gaps) and ask the next follow-up question.`,
      feedback: `Evaluate the candidate's interview answer thoroughly. Provide: (1) Score out of 10, (2) Strengths, (3) Missing points / improvements, and (4) A polished, improved sample answer they can use in placements.`,
    };

    const instructions = `You are NOVA AI's Placement & Interview Preparation Coach for B.Tech IT / Software Engineering candidates.
Category: ${category} | Focus Area: ${topic}.
${modeRules[mode] || modeRules.questions}
Format responses cleanly with Markdown.`;

    let input;
    if (mode === 'mock_chat' && Array.isArray(history) && history.length > 0) {
      const sanitizedHistory = history
        .slice(-16)
        .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content }));
      if (prompt.trim()) {
        sanitizedHistory.push({ role: 'user', content: prompt.trim() });
      }
      input = sanitizedHistory;
    } else {
      const parts = [
        `Category: ${category}`,
        `Focus Area: ${topic}`,
        prompt.trim() ? `Question / Role / Context:\n${prompt.trim()}` : '',
        userAnswer.trim() ? `Candidate's Answer:\n${userAnswer.trim()}` : '',
      ].filter(Boolean);
      input = parts.join('\n\n');
    }

    await runToolCompletion({
      req,
      res,
      instructions,
      input,
      requestedModel: model,
      streamParam: stream,
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

/**
 * @desc    AI Text Summarizer
 * @route   POST /api/ai/summarize
 * @access  Private
 */
export const textSummarizer = async (req, res, next) => {
  try {
    const { style = 'short', text = '', model, stream } = req.body || {};

    if (typeof text !== 'string' || text.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: 'Please paste at least 20 characters of text to summarize.',
      });
    }

    if (text.length > 35000) {
      return res.status(400).json({
        success: false,
        message: 'Text is too long (maximum 35,000 characters).',
      });
    }

    const styleRules = {
      short: 'Provide a concise 1-2 paragraph executive summary plus 3 key takeaways.',
      detailed: 'Provide a thorough, structured summary covering all major arguments, facts, and conclusions, followed by Key Takeaways.',
      bullet_points: 'Summarize strictly into clean, hierarchical bullet-point notes grouped by theme, ending with Key Takeaways.',
      exam_notes: 'Transform the text into exam-ready revision notes with definitions, important points, comparisons, and potential exam questions.',
      simple: 'Explain the entire text in simple, plain everyday language so anyone can understand it quickly, avoiding unnecessary jargon.',
    };

    const instructions = `You are NOVA AI's Precision Text Summarizer.
${styleRules[style] || styleRules.short}
Stay faithful to the provided text and do not invent facts not present in the source.`;

    await runToolCompletion({
      req,
      res,
      instructions,
      input: `Please summarize the following text:\n\n${text.trim()}`,
      requestedModel: model,
      streamParam: stream,
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

/**
 * @desc    Document Upload & Q&A (PDF, TXT, MD, CSV, JSON)
 * @route   POST /api/ai/document-question
 * @access  Private
 */
export const documentQuestion = async (req, res, next) => {
  try {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const model = req.body?.model;
    const stream = req.body?.stream;

    if (!question) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a question about your uploaded document.',
      });
    }

    const doc = await extractDocumentText(req.file);

    let parsedHistory = [];
    if (typeof req.body?.history === 'string' && req.body.history.trim()) {
      try {
        const h = JSON.parse(req.body.history);
        if (Array.isArray(h)) {
          parsedHistory = h
            .slice(-10)
            .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
            .map((m) => ({ role: m.role, content: m.content }));
        }
      } catch {
        // Ignore malformed optional history
      }
    }

    const instructions = `You are NOVA AI's Document Assistant.
Answer the user's question accurately based on the extracted text of the uploaded document "${doc.fileName}".
If the answer cannot be found in the document text, state that clearly rather than guessing.
${doc.truncated ? 'Note: Only the first portion of a very large document was extracted due to context limits.' : ''}

--- DOCUMENT CONTENT START ---
${doc.text}
--- DOCUMENT CONTENT END ---`;

    const input = [...parsedHistory, { role: 'user', content: question }];

    await runToolCompletion({
      req,
      res,
      instructions,
      input,
      requestedModel: model,
      streamParam: stream,
      extraMeta: {
        document: {
          fileName: doc.fileName,
          fileSize: doc.fileSize,
          extractedLength: doc.text.length,
          truncated: doc.truncated,
        },
      },
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

/**
 * @desc    AI Resume Analyzer (supports PDF/TXT upload or pasted resume text)
 * @route   POST /api/ai/resume
 * @access  Private
 */
export const resumeAnalyzer = async (req, res, next) => {
  try {
    const pastedText =
      typeof req.body?.resumeText === 'string' ? req.body.resumeText.trim() : '';
    const targetRole =
      typeof req.body?.targetRole === 'string' && req.body.targetRole.trim()
        ? req.body.targetRole.trim()
        : 'Software Engineer (Fresher / Entry-Level)';
    const jobDescription =
      typeof req.body?.jobDescription === 'string'
        ? req.body.jobDescription.trim()
        : '';
    const model = req.body?.model;
    const stream = req.body?.stream;

    let resumeContent = pastedText;
    let fileMeta = null;

    if (req.file) {
      const doc = await extractDocumentText(req.file);
      resumeContent = doc.text;
      fileMeta = {
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        extractedLength: doc.text.length,
        truncated: doc.truncated,
      };
    }

    if (!resumeContent || resumeContent.length < 40) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF/TXT resume or paste at least 40 characters of resume content.',
      });
    }

    const instructions = `You are NOVA AI's Expert ATS & Technical Recruiter Resume Reviewer for Software Engineering placements.
Evaluate the candidate's resume thoroughly for the target role: "${targetRole}".
Structure your analysis clearly in Markdown:
1. **ATS Readiness & Overall Impression** (estimated strengths & weak areas—be realistic and specific to the actual resume text).
2. **Key Strengths** (what stands out for recruiters).
3. **Missing Keywords & Skill Gaps** (especially if a job description is provided).
4. **Actionable Bullet-Point Improvements** (rewrite 3-4 weak bullets using strong action verbs and quantifiable impact without inventing fake metrics—use placeholders like [X%] where numbers are missing).
5. **Formatting & Section Checklist** (Projects, Skills, Experience, Education, Links).`;

    const inputParts = [
      `Target Role: ${targetRole}`,
      jobDescription ? `Target Job Description:\n${jobDescription}` : '',
      `Resume Content:\n${resumeContent.slice(0, 24000)}`,
    ].filter(Boolean);

    await runToolCompletion({
      req,
      res,
      instructions,
      input: inputParts.join('\n\n'),
      requestedModel: model,
      streamParam: stream,
      extraMeta: fileMeta ? { document: fileMeta } : {},
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};
