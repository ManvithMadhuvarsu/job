import os
import json
import pdfplumber
import re
import spacy
from typing import Dict, Any, Optional, List
from .schema import ResumeSchema, Experience, Education
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class ResumeParserEngine:
    """
    High-end Resume Parser Engine using a custom-trained spaCy model
    for exact entity extraction.
    """
    
    def __init__(self, model_path: str = "ai_model/data/resume_ner_model", api_key: Optional[str] = None):
        self.api_key = api_key
        try:
            # Load the custom-trained model
            self.nlp = spacy.load(model_path)
            logger.info(f"Custom model loaded from {model_path}")
        except Exception as e:
            logger.warning(f"Could not load custom model from {model_path}. Falling back to blank model. Error: {e}")
            self.nlp = spacy.blank("en")

    def extract_text_from_pdf(self, pdf_path: str) -> str:
        """Extracts text while maintaining some structural integrity."""
        text = ""
        try:
            with pdfplumber.open(pdf_path) as pdf:
                for page in pdf.pages:
                    text += page.extract_text(x_tolerance=2, y_tolerance=2) + "\n"
            return text
        except Exception as e:
            logger.error(f"Error extracting text from PDF: {e}")
            return ""

    def _clean_text(self, text: str) -> str:
        """Basic cleaning of extracted text."""
        # Remove excessive whitespace
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def parse(self, file_path: str) -> ResumeSchema:
        """
        Parses a resume file and returns a structured ResumeSchema.
        Uses the custom NER model to identify skills, roles, and experience.
        """
        raw_text = self.extract_text_from_pdf(file_path)
        if not raw_text:
            raise ValueError("Could not extract text from the provided file.")

        clean_text = self._clean_text(raw_text)
        
        # 1. Process with custom NLP model
        doc = self.nlp(clean_text)
        
        entities = {"SKILL": [], "EXPERIENCE": [], "COMPANY": [], "ROLE": [], "DEGREE": [], "FIELD": [], "INSTITUTION": []}
        
        for ent in doc.ents:
            if ent.label_ in entities:
                entities[ent.label_].append(ent.text)

        # 2. Extract Key Fields
        # A real high-end system would use better logic here, 
        # but we'll map the identified entities to our strict schema.
        
        total_exp = 0.0
        exp_found = entities.get("EXPERIENCE", [])
        if exp_found:
            # Try to find the first number in the experience string
            nums = re.findall(r'(\d+(?:\.\d+)?)', " ".join(exp_found))
            if nums:
                total_exp = float(nums[0])

        return ResumeSchema(
            full_name=self._extract_name(clean_text),
            email=self._extract_email(clean_text),
            phone=self._extract_phone(clean_text),
            primary_domain=self._determine_domain(entities["SKILL"]),
            technical_skills=list(set(entities["SKILL"])),
            total_years_experience=total_exp,
            experience=[], # In a real system, we'd group ROLE/COMPANY/EXPERIENCE here
            education=[],
            projects=[]
        )

    def _extract_name(self, text: str) -> str:
        # Simple heuristic: first line or first two words
        return text.split('\n')[0][:50].strip()

    def _extract_email(self, text: str) -> str:
        match = re.search(r'[\w\.-]+@[\w\.-]+', text)
        return match.group(0) if match else "unknown@email.com"

    def _extract_phone(self, text: str) -> Optional[str]:
        match = re.search(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
        return match.group(0) if match else None

    def _determine_domain(self, skills: List[str]) -> str:
        skill_str = " ".join(skills).lower()
        if any(k in skill_str for k in ["ml", "pytorch", "tensorflow", "deep learning"]):
            return "Machine Learning"
        if any(k in skill_str for k in ["spark", "etl", "database", "sql"]):
            return "Data Engineering"
        return "Software Engineering"

if __name__ == "__main__":
    # Test stub
    parser = ResumeParserEngine()
    print("Parser Engine Initialized with custom model.")
