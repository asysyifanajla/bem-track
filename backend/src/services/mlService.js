
const ML_SERVICE_URL = "http://127.0.0.1:8000";

const LABEL_MAPPING = {
    L1: "Organizational Development & Cadreization",
    L2: "Education, Training & Career",
    L3: "Social, Community Service & External Relations",
    L4: "Media, Information & Publication",
    L5: "Strategic Administration & Finance",
};

export const predictProgramCategory = async (judul, deskripsi) => {
    const response = await fetch(`${ML_SERVICE_URL}/predict`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            judul,
            deskripsi,
        }),
    });

    if (!response.ok) {
        throw new Error("Gagal menghubungi ML Service");
    }

    const result = await response.json();

    return result.predicted_labels.map((label) => ({
        category_name: LABEL_MAPPING[label],
        confidence_score: result.probabilities[label],
        is_auto_tagged: true,
    }));
};
