
import { INDOBERT_API_URL } from './constants';

export interface IndoBERTClassifyRequest {
  title: string;
  description: string;
}

export interface IndoBERTClassifyResponse {
  judul: string;
  predicted_labels: string[];
  probabilities: Record<string, number>;
}

export interface IndoBERTPrediction {
  label: string;
  category: string;
  confidence: number;
}

export interface IndoBERTStatus {
  status: 'online' | 'offline' | 'loading';
  model_name: string;
  version: string;
}

// Mapping label dari model ke nama kategori
const LABEL_MAPPING: Record<string, string> = {
  L1: 'Organizational Development & Cadreization',
  L2: 'Education, Training & Career',
  L3: 'Social, Community Service & External Relations',
  L4: 'Media, Information & Publication',
  L5: 'Strategic Administration & Finance',
};

// Check ML service status
export async function checkIndoBERTStatus(): Promise<IndoBERTStatus> {
  try {
    const response = await fetch(`${INDOBERT_API_URL}/health`, {
      signal: AbortSignal.timeout(2500),
    });

    if (!response.ok) {
      throw new Error('ML Service tidak tersedia');
    }

    return await response.json();
  } catch {
    return {
      status: 'offline',
      model_name: 'IndoBERT Multi-Label',
      version: 'indobenchmark/indobert-base-p1',
    };
  }
}

// Classify proposal using FastAPI
export async function classifyWithIndoBERT(
  payload: IndoBERTClassifyRequest
): Promise<IndoBERTClassifyResponse | null> {
  try {
    const response = await fetch(`${INDOBERT_API_URL}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        judul: payload.title,
        deskripsi: payload.description,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error('Gagal melakukan prediksi IndoBERT');
    }

    return await response.json();
  } catch (error) {
    console.error('IndoBERT prediction error:', error);
    return null;
  }
}

// Convert model response into frontend prediction format
export function mapIndoBERTPredictions(
  result: IndoBERTClassifyResponse
): IndoBERTPrediction[] {
  return result.predicted_labels.map((label) => ({
    label,
    category: LABEL_MAPPING[label] || label,
    confidence: result.probabilities[label] ?? 0,
  }));
}
