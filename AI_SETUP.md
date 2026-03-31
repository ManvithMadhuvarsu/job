# 🧠 HIGH-END AI RESUME PARSER & JOB MATCHER

This module provides a strictly exact AI pipeline for doc analysis, entity extraction, and job recommendation.

## 🛠️ Components

1.  **NER Trainer (`ai_model/train_ner.py`)**: 
    - Trains a custom spaCy model specifically to identify Resume-specific entities like `SKILL`, `COMPANY`, `DEGREE`, and `EXPERIENCE`.
    - This ensures **"Strictly Exact"** extraction.

2.  **Parser Engine (`ai_model/parser/engine.py`)**: 
    - Uses `pdfplumber` for layout-aware text extraction.
    - Uses the trained NER model or an LLM (like GPT-4) to structure the data into a validated JSON schema.

3.  **Strict Matcher (`ai_model/matcher/ranker.py`)**: 
    - Compares the parsed resume against your scraped jobs in `AI_ML_Jobs_Real.xlsx`.
    - Applies hard filters for experience and semantic matching for skills.

## 🚀 Quick Start

### 1. Install AI Dependencies
```bash
pip install -r requirements_ai.txt
python -m spacy download en_core_web_sm
```

### 2. Train the NER Model (Zero to One)
This will create a specialized NLP model for resume data.
```bash
python -m ai_model.train_ner
```

### 3. Run the Recommendation Pipeline
Place your resume as `test_resume.pdf` in the root folder and run:
```bash
python -m ai_model.runner
```

## 🎯 Architecture for "Strictly Exact" Results
To achieve high-end accuracy, the system uses **Pydantic Validation**. If a resume field doesn't match the expected type or structure, it's flagged, ensuring only clean data reaches the matching engine.

### Future Improvements
- **LayoutLMv3**: For visual document understanding (parsing resumes with complex formatting).
- **Vector DB**: Integration with ChromaDB or Pinecone for real-time semantic searching of thousands of jobs.
- **Fine-tuned Llama-3**: For offline high-end extraction without cloud APIs.
