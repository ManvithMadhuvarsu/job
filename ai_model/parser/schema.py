from typing import List, Optional
from pydantic import BaseModel, Field

class Experience(BaseModel):
    role: str = Field(..., description="The job title or role held")
    company: str = Field(..., description="The name of the company")
    duration: str = Field(..., description="Duration of employment (e.g., '2 years', 'Jan 2021 - Present')")
    years: float = Field(0.0, description="Numerical value of years of experience in this role")
    description: List[str] = Field(default_factory=list, description="Key responsibilities or achievements")

class Education(BaseModel):
    degree: str = Field(..., description="The degree obtained (e.g., 'B.Tech', 'MS')")
    institution: str = Field(..., description="The university or college")
    year: Optional[str] = Field(None, description="Year of completion")
    cgpa_percentage: Optional[str] = Field(None, description="CGPA or Percentage obtained")

class ResumeSchema(BaseModel):
    full_name: str = Field(..., description="Full name of the candidate")
    email: str = Field(..., description="Contact email address")
    phone: Optional[str] = Field(None, description="Contact phone number")
    location: Optional[str] = Field(None, description="Current city/state")
    
    technical_skills: List[str] = Field(default_factory=list, description="List of technical skills (e.g., 'Python', 'PyTorch', 'AWS')")
    soft_skills: List[str] = Field(default_factory=list, description="List of soft skills")
    
    experience: List[Experience] = Field(default_factory=list, description="Professional experience details")
    education: List[Education] = Field(default_factory=list, description="Educational background")
    
    projects: List[str] = Field(default_factory=list, description="Significant projects and their details")
    
    total_years_experience: float = Field(0.0, description="Calculated total years of professional experience")
    
    primary_domain: str = Field(..., description="The main domain of expertise (e.g., 'NLP', 'Computer Vision', 'Data Engineering')")

class MatchResult(BaseModel):
    job_id: str
    job_title: str
    company: str
    match_score: float = Field(..., ge=0.0, le=100.0)
    matching_skills: List[str]
    missing_critical_skills: List[str]
    experience_match: bool
    recommendation_reason: str
