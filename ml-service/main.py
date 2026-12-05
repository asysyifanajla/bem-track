
from fastapi import FastAPI
from pydantic import BaseModel
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
import os

app = FastAPI(title="BEM-Track ML Service")

# Lokasi model IndoBERT
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model_indobert_bem_exp2")

# Urutan label
LABELS = ["L1", "L2", "L3", "L4", "L5"]

# Threshold prediksi
THRESHOLD = 0.5

# Load model dan tokenizer
tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_PATH)

model.eval()


class PredictionRequest(BaseModel):
    judul: str
    deskripsi: str


@app.get("/")
def home():
    return {
        "message": "BEM-Track ML Service is running"
    }


@app.post("/predict")
def predict(request: PredictionRequest):

    text = request.deskripsi

    inputs = tokenizer(
        text,
        return_tensors="pt",
        truncation=True,
        padding=True,
        max_length=256
    )

    with torch.no_grad():
        outputs = model(**inputs)
        probabilities = torch.sigmoid(outputs.logits)

    probabilities = probabilities[0].tolist()

    predictions = [
        LABELS[i]
        for i, probability in enumerate(probabilities)
        if probability >= THRESHOLD
    ]

    return {
        "judul": request.judul,
        "predicted_labels": predictions,
        "probabilities": {
            LABELS[i]: round(probabilities[i], 4)
            for i in range(len(LABELS))
        }
    }
