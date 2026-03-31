// src/services/aiParser.ts
import OpenAI from 'openai';
import { ParsedResume, ATSScore, ATSImprovement } from '../types';
import { logger } from '../utils/logger';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = 'gpt-4o-mini'; // fast + cheap; upgrade to gpt-4o for best accuracy

export const aiParser = {
  /**
   * Parse raw resume text into structured ParsedResume using GPT-4.
   */
  async parseResume(resumeText: string): Promise<ParsedResume> {
    logger.debug('Parsing resume with AI', { chars: resumeText.length });

    const systemPrompt = `You are an expert resume parser. Extract structured data from resumes.
Always respond with valid JSON only — no markdown, no backticks, no explanation.
If a field is not present in the resume, use null or an empty array as appropriate.`;

    const userPrompt = `Parse the following resume and return a JSON object with this exact structure:
{
  "name": "Full Name",
  "email": "email@example.com",
  "phone": "+1-555-0123 or null",
  "location": "City, State or null",
  "summary": "Professional summary paragraph or null",
  "skills": ["skill1", "skill2", ...],
  "experience": [
    {
      "company": "Company Name",
      "title": "Job Title",
      "startDate": "YYYY-MM",
      "endDate": "YYYY-MM or null",
      "current": true/false,
      "description": "Role description and achievements",
      "skills": ["skill1", "skill2"]
    }
  ],
  "education": [
    {
      "institution": "University Name",
      "degree": "Bachelor of Science",
      "field": "Computer Science",
      "startDate": "YYYY-MM",
      "endDate": "YYYY-MM or null",
      "gpa": "3.8 or null"
    }
  ],
  "certifications": ["Cert1", "Cert2"],
  "languages": ["English", "Spanish"],
  "keywords": ["top 15-20 most important professional keywords for job searching"],
  "jobTitles": ["3-5 job titles this person would apply to"],
  "industries": ["primary industries this person works in"],
  "experienceYears": 5
}

Resume text:
---
${resumeText}
---`;

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 3000,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content ?? '{}';

    try {
      const parsed = JSON.parse(content) as ParsedResume;
      // Ensure arrays are always arrays
      parsed.skills = parsed.skills ?? [];
      parsed.experience = parsed.experience ?? [];
      parsed.education = parsed.education ?? [];
      parsed.keywords = parsed.keywords ?? [];
      parsed.jobTitles = parsed.jobTitles ?? [];
      parsed.industries = parsed.industries ?? [];
      parsed.certifications = parsed.certifications ?? [];
      parsed.languages = parsed.languages ?? [];
      return parsed;
    } catch (e) {
      logger.error('Failed to parse AI response as JSON', { content, error: e });
      throw new Error('Resume parsing failed: invalid AI response');
    }
  },

  /**
   * Calculate ATS score for a parsed resume.
   * Returns detailed breakdown + actionable improvements.
   */
  async calculateATSScore(parsedResume: ParsedResume, targetRole?: string): Promise<ATSScore> {
    logger.debug('Calculating ATS score', {
      skills: parsedResume.skills.length,
      experience: parsedResume.experience.length,
    });

    const systemPrompt = `You are an ATS (Applicant Tracking System) expert who evaluates resumes.
Score resumes honestly — most people score 50-75. Only exceptional resumes score 85+.
Always respond with valid JSON only.`;

    const roleHint = targetRole ? `The candidate is targeting: "${targetRole}" roles.` : '';

    const userPrompt = `Evaluate this parsed resume data and return an ATS score as JSON.
${roleHint}

Resume data:
${JSON.stringify(parsedResume, null, 2)}

Return this exact JSON structure:
{
  "overall": 74,
  "breakdown": {
    "keywords": 80,
    "formatting": 90,
    "skills": 75,
    "experience": 70,
    "education": 65
  },
  "improvements": [
    {
      "category": "Keywords|Skills|Experience|Formatting|Summary|Education",
      "priority": "high|medium|low",
      "suggestion": "Specific actionable suggestion",
      "impact": "What improvement this would make"
    }
  ],
  "strengths": ["strength1", "strength2", "strength3"],
  "missingKeywords": ["keyword1", "keyword2", "keyword3"],
  "calculatedAt": "${new Date().toISOString()}"
}

Scoring criteria:
- keywords (0-100): density and relevance of industry keywords
- formatting (0-100): structure, section headers, dates, contact info completeness
- skills (0-100): breadth and depth of technical/soft skills listed
- experience (0-100): years, progression, quantified achievements, action verbs
- education (0-100): degree relevance, institution, GPA if listed

Provide 3-5 improvements, prioritized by impact.
List 3-8 missing keywords that would strengthen the resume.
List 2-4 genuine strengths.`;

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
      max_tokens: 2000,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content ?? '{}';

    try {
      const score = JSON.parse(content) as ATSScore;
      score.calculatedAt = new Date().toISOString();
      score.improvements = score.improvements ?? [];
      score.strengths = score.strengths ?? [];
      score.missingKeywords = score.missingKeywords ?? [];
      return score;
    } catch (e) {
      logger.error('Failed to parse ATS score JSON', { content, error: e });
      throw new Error('ATS scoring failed: invalid AI response');
    }
  },

  /**
   * Calculate how well a job matches a candidate's resume.
   * Returns a 0-100 score.
   */
  async calculateMatchScore(
    resumeKeywords: string[],
    resumeSkills: string[],
    jobDescription: string,
    jobSkills: string[],
    jobTitle: string
  ): Promise<number> {
    // Fast heuristic-based scoring (no API call needed)
    const resumeTerms = new Set(
      [...resumeKeywords, ...resumeSkills].map((k) => k.toLowerCase())
    );

    const jobTerms = [...jobSkills, jobTitle]
      .flatMap((s) => s.toLowerCase().split(/[\s,/]+/))
      .filter((t) => t.length > 2);

    const jobDescTerms = jobDescription
      .toLowerCase()
      .split(/[\s,./;:()\n]+/)
      .filter((t) => t.length > 3 && resumeTerms.has(t));

    const skillMatches = jobSkills.filter((s) =>
      resumeTerms.has(s.toLowerCase())
    ).length;

    const descMatches = new Set(jobDescTerms).size;

    const skillScore = Math.min(100, (skillMatches / Math.max(jobSkills.length, 1)) * 100);
    const descScore = Math.min(100, (descMatches / Math.max(resumeKeywords.length, 1)) * 80);

    const raw = skillScore * 0.6 + descScore * 0.4;

    // Normalize to a realistic range (40–98)
    const normalized = Math.round(40 + (raw / 100) * 58);
    return Math.min(98, Math.max(40, normalized));
  },
};
