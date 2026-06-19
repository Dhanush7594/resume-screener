const SKILLS = [
  'javascript', 'typescript', 'react', 'next.js', 'node.js', 'express',
  'mongodb', 'mysql', 'postgresql', 'sql', 'html', 'css', 'java', 'python',
  'c++', 'c#', '.net', 'spring boot', 'angular', 'vue', 'aws', 'azure',
  'gcp', 'docker', 'kubernetes', 'git', 'rest api', 'graphql', 'redis',
  'machine learning', 'data analysis', 'power bi', 'tableau', 'excel',
  'figma', 'agile', 'scrum', 'linux', 'devops', 'ci/cd', 'firebase',
  'django', 'flask', 'fastapi', 'php', 'laravel', 'ruby', 'rails'
];

const EDUCATION = ['phd', 'doctorate', 'master', 'm.tech', 'mba', 'bachelor', 'b.tech', 'b.e', 'degree', 'diploma'];
const STOP_WORDS = new Set(['the', 'and', 'with', 'for', 'that', 'this', 'from', 'are', 'you', 'our', 'will', 'have', 'has', 'job', 'role', 'work', 'years', 'year']);

function normalized(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9+#.\/\- ]/g, ' ');
}

function extractSkills(text) {
  const value = ` ${normalized(text)} `;
  return SKILLS.filter((skill) => value.includes(` ${skill} `) || value.includes(`${skill},`) || value.includes(`${skill}/`));
}

function requiredYears(text) {
  const matches = [...normalized(text).matchAll(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)/g)];
  return matches.length ? Math.max(...matches.map((match) => Number(match[1]))) : 0;
}

function educationLevel(text) {
  const value = normalized(text);
  const index = EDUCATION.findIndex((term) => value.includes(term));
  return index < 0 ? 0 : EDUCATION.length - index;
}

function keywordSimilarity(resume, jd) {
  const words = (value) => normalized(value).split(/\s+/).filter((word) => word.length > 2 && !STOP_WORDS.has(word));
  const jdWords = words(jd);
  const resumeSet = new Set(words(resume));
  if (!jdWords.length) return 0;
  return Math.round((jdWords.filter((word) => resumeSet.has(word)).length / jdWords.length) * 100);
}

function scoreResume(resume, jd) {
  const jdSkills = extractSkills(jd);
  const resumeSkills = extractSkills(resume);
  const matchedSkills = jdSkills.filter((skill) => resumeSkills.includes(skill));
  const missingSkills = jdSkills.filter((skill) => !resumeSkills.includes(skill));
  const skills = jdSkills.length ? Math.round((matchedSkills.length / jdSkills.length) * 100) : keywordSimilarity(resume, jd);

  const requestedYears = requiredYears(jd);
  const candidateYears = requiredYears(resume);
  const experience = requestedYears ? Math.min(100, Math.round((candidateYears / requestedYears) * 100)) : 100;

  const requiredEducation = educationLevel(jd);
  const candidateEducation = educationLevel(resume);
  const education = requiredEducation ? Math.min(100, Math.round((candidateEducation / requiredEducation) * 100)) : 100;
  const keywords = keywordSimilarity(resume, jd);
  const score = Math.round(skills * 0.45 + experience * 0.25 + education * 0.1 + keywords * 0.2);

  return {
    score: Math.max(0, Math.min(100, score)),
    matchedSkills,
    missingSkills,
    factors: { skills, experience, education, keywords },
    summary: `${matchedSkills.length} of ${jdSkills.length || 0} identified skills match. Experience evidence: ${candidateYears || 'not detected'} year(s).`
  };
}

module.exports = { extractSkills, scoreResume };
