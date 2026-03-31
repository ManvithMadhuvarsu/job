import os
import sys
from ai_model.parser.engine import ResumeParserEngine
from ai_model.matcher.ranker import JobMatcher
from ai_model.parser.schema import ResumeSchema

def main():
    print("--- 🚀 HIGH-END AI RESUME ANALYSIS & JOB MATCHING ---")
    
    # 1. Setup paths
    excel_path = "AI_ML_Jobs_Real.xlsx"
    # Ensure Excel exists (for demo purposes)
    if not os.path.exists(excel_path):
        print(f"Error: {excel_path} not found. Please run the job extractor first.")
        return

    # 2. Initialize Engines
    # In a real setup, you'd pass an API key for 'High-End' results
    parser = ResumeParserEngine(api_key=os.getenv("OPENAI_API_KEY"))
    matcher = JobMatcher(excel_path)

    # 3. Process Resume
    # For demo, we'll use a mocked resume if no PDF provided
    resume_path = "test_resume.pdf"
    
    # If the user hasn't provided a resume, we'll demonstrate with a manual schema
    if not os.path.exists(resume_path):
        print("No 'test_resume.pdf' found. Using sample profile for demonstration...")
        profile = ResumeSchema(
            full_name="Alex Data Scientist",
            email="alex@example.com",
            primary_domain="Machine Learning",
            technical_skills=["Python", "PyTorch", "NLP", "Scikit-learn"],
            total_years_experience=2.5,
            experience=[],
            education=[],
            projects=["Fine-tuned BERT for Sentiment Analysis"]
        )
    else:
        print(f"Parsing Resume: {resume_path}")
        profile = parser.parse(resume_path)

    print(f"\n✅ Profile Analyzed: {profile.full_name}")
    print(f"Skills: {', '.join(profile.technical_skills)}")
    print(f"Experience: {profile.total_years_experience} years")

    # 4. Strictly Match Jobs
    print("\n🔍 Matching against strictly verified jobs...")
    recommendations = matcher.match(profile)

    if not recommendations:
        print("No exact matches found for your strict profile requirements.")
    else:
        print(f"Found {len(recommendations)} strict matches:\n")
        for i, rec in enumerate(recommendations[:5]): # Top 5
            print(f"{i+1}. [{rec.match_score}% Match] {rec.job_title} at {rec.company}")
            print(f"   Reason: {rec.recommendation_reason}")
            print("-" * 30)

if __name__ == "__main__":
    main()
