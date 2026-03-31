import spacy
import random
from spacy.training.example import Example
from spacy.util import minibatch, compounding
import os

# Expanded Training Data for better accuracy
TRAIN_DATA = [
    ("Experience in Python and PyTorch for 3 years at Google.", {"entities": [(14, 20, "SKILL"), (25, 32, "SKILL"), (37, 44, "EXPERIENCE"), (48, 54, "COMPANY")]}),
    ("MS in Computer Science from Stanford University.", {"entities": [(0, 2, "DEGREE"), (6, 22, "FIELD"), (28, 47, "INSTITUTION")]}),
    ("Skilled in Data Engineering, Spark, and SQL.", {"entities": [(11, 27, "SKILL"), (29, 34, "SKILL"), (40, 43, "SKILL")]}),
    ("Worked as an AI Engineer at Amazon for 2 years.", {"entities": [(13, 24, "ROLE"), (28, 34, "COMPANY"), (39, 46, "EXPERIENCE")]}),
    ("Proficient in TensorFlow, Keras, and Scikit-learn.", {"entities": [(14, 24, "SKILL"), (26, 31, "SKILL"), (37, 49, "SKILL")]}),
    ("B.Tech in Information Technology from IIT Madras.", {"entities": [(0, 6, "DEGREE"), (10, 32, "FIELD"), (38, 48, "INSTITUTION")]}),
    ("5 years of experience in Deep Learning and NLP at Microsoft.", {"entities": [(0, 7, "EXPERIENCE"), (25, 38, "SKILL"), (43, 46, "SKILL"), (50, 59, "COMPANY")]}),
    ("Data Scientist with expertise in AWS, Docker, and Kubernetes.", {"entities": [(0, 14, "ROLE"), (33, 36, "SKILL"), (38, 44, "SKILL"), (50, 60, "SKILL")]}),
    ("Completed a project on Computer Vision using OpenCV.", {"entities": [(23, 38, "FIELD"), (45, 51, "SKILL")]}),
    ("Senior ML Engineer at Flipkart, specialized in Reinforcement Learning.", {"entities": [(0, 18, "ROLE"), (22, 30, "COMPANY"), (47, 69, "SKILL")]}),
]

def train_model(output_dir="ai_model/data/resume_ner_model", n_iter=40):
    """Fine-tunes a pre-trained NER model for high-accuracy Resume Parsing."""
    print("Starting Fine-tuning of High-End Resume NER Model...")
    
    # Use pre-trained model instead of blank for better baseline
    try:
        nlp = spacy.load("en_core_web_sm")
        print("Loaded pre-trained en_core_web_sm model.")
    except:
        print("Pre-trained model not found. Using blank model.")
        nlp = spacy.blank("en")
    
    # Add the NER pipe if it doesn't exist
    if "ner" not in nlp.pipe_names:
        ner = nlp.add_pipe("ner", last=True)
    else:
        ner = nlp.get_pipe("ner")
    
    # Add new labels to the NER pipe
    for _, annotations in TRAIN_DATA:
        for ent in annotations.get("entities"):
            ner.add_label(ent[2])

    # Disable other pipes during training
    other_pipes = [pipe for pipe in nlp.pipe_names if pipe != "ner"]
    with nlp.disable_pipes(*other_pipes):
        # Initialize/Begin training
        if nlp.config.get("training"):  # For saved models
             optimizer = nlp.resume_training()
        else:
             optimizer = nlp.begin_training()

        for itn in range(n_iter):
            random.shuffle(TRAIN_DATA)
            losses = {}
            batches = minibatch(TRAIN_DATA, size=compounding(4.0, 32.0, 1.001))
            for batch in batches:
                for text, annotations in batch:
                    doc = nlp.make_doc(text)
                    example = Example.from_dict(doc, annotations)
                    nlp.update([example], drop=0.35, losses=losses, sgd=optimizer)
            
            if itn % 5 == 0:
                print(f"Iteration {itn} - Losses: {losses}")

    # Save model
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    nlp.to_disk(output_dir)
    print(f"Model saved to {output_dir}")

if __name__ == "__main__":
    train_model()
