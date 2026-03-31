import pandas as pd
import numpy as np
from typing import List, Dict
from ..parser.schema import ResumeSchema, MatchResult
import re

class JobMatcher:
    """
    Strict AI Matcher that ranks jobs based on resume data.
    """
    
    def __init__(self, excel_path: str):
        self.excel_path = excel_path
        self.jobs_df = self._load_jobs()

    def _load_jobs(self) -> pd.DataFrame:
        try:
            return pd.read_excel(self.excel_path)
        except Exception as e:
            print(f"Error loading jobs: {e}")
            return pd.DataFrame()

    def _calculate_skill_score(self, resume_skills: List[str], job_title: str) -> float:
        """Simple skill/title keyword overlap."""
        score = 0
        job_title_lower = job_title.lower()
        for skill in resume_skills:
            if skill.lower() in job_title_lower:
                score += 10
        return min(score, 50) # Cap at 50

    def match(self, resume: ResumeSchema) -> List[MatchResult]:
        """
        Ranks jobs from the database against the parsed resume.
        """
        results = []
        
        for index, row in self.jobs_df.iterrows():
            job_title = str(row.get('Job Title', ''))
            company = str(row.get('Company', ''))
            job_url = str(row.get('URL', '')) # Current Excel has 'URL' or 'Apply Link'? 
            # From SETUP.md it says 'DIRECT APPLY LINK'.
            
            # 1. Skill Score
            skill_score = self._calculate_skill_score(resume.technical_skills, job_title)
            
            # 2. Experience Filter (Strict)
            # Job might say '2-5 years' or '0-3 years'
            job_exp_str = str(row.get('Experience', '0'))
            job_exp_nums = re.findall(r'\d+', job_exp_str)
            min_job_exp = int(job_exp_nums[0]) if job_exp_nums else 0
            
            exp_match = resume.total_years_experience >= min_job_exp
            
            # 3. Final Score Calculation
            final_score = skill_score
            if exp_match:
                final_score += 30
            else:
                final_score -= 20 # Penalty for lack of experience
            
            # Boost if domain matches
            if resume.primary_domain.lower() in job_title.lower():
                final_score += 20
                
            final_score = max(0, min(100, final_score))
            
            if final_score > 60: # Only recommend 'Strict' matches
                results.append(MatchResult(
                    job_id=str(index),
                    job_title=job_title,
                    company=company,
                    match_score=final_score,
                    matching_skills=[s for s in resume.technical_skills if s.lower() in job_title.lower()],
                    missing_critical_skills=[],
                    experience_match=exp_match,
                    recommendation_reason=f"Strong match for {resume.primary_domain} roles with {resume.total_years_experience} years of experience."
                ))
                
        # Sort by score descending
        results.sort(key=lambda x: x.match_score, reverse=True)
        return results

if __name__ == "__main__":
    print("Matcher Engine Initialized.")
