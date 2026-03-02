#!/usr/bin/env python3
"""
Plagiarism Detection Server
Loads plagiarism_model.pkl and serves predictions via HTTP.
No Flask needed — uses Python's built-in http.server.

Usage:
  python3 server.py
  → Runs on http://localhost:5001

Frontend sends POST /predict with JSON: { "text": "...", "source_text": "..." (optional) }
Server returns JSON: { "score": 0-100, "prediction": 0|1, "features": {...}, "matched_source": "..." }
"""

import os
import sys
import json
import string
import warnings
import numpy as np
import joblib
from http.server import HTTPServer, BaseHTTPRequestHandler
from sklearn.feature_extraction.text import CountVectorizer

# Suppress version warnings (model trained on sklearn 1.6.1, running on 1.8.0)
warnings.filterwarnings("ignore", category=UserWarning)

# --- Paths ---
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(SCRIPT_DIR, "plagiarism_model.pkl")
DATA_DIR = os.path.join(SCRIPT_DIR, "data")

# --- Load source documents ---
SOURCE_FILES = {
    "Inheritance (OOP)": os.path.join(DATA_DIR, "orig_taska.txt"),
    "PageRank": os.path.join(DATA_DIR, "orig_taskb.txt"),
    "Vector Space Model": os.path.join(DATA_DIR, "orig_taskc.txt"),
    "Bayes Theorem": os.path.join(DATA_DIR, "orig_taskd.txt"),
    "Dynamic Programming": os.path.join(DATA_DIR, "orig_taske.txt"),
}


def clean_text(text):
    text = text.lower()
    text = text.translate(str.maketrans('', '', string.punctuation))
    return text


def containment(ngram_array):
    intersection = np.sum(np.amin(ngram_array, axis=0))
    answer_cnt = np.sum(ngram_array[0])
    return float(intersection / answer_cnt) if answer_cnt != 0 else 0.0


def calculate_containment(answer_text, source_text, n):
    vectorizer = CountVectorizer(ngram_range=(n, n))
    ngrams = vectorizer.fit_transform([answer_text, source_text])
    ngram_array = ngrams.toarray()
    return containment(ngram_array)


def lcs_norm_word(answer_text, source_text):
    words_A = answer_text.split()
    words_S = source_text.split()
    m = len(words_S)
    n = len(words_A)
    if n == 0:
        return 0.0
    dp = np.zeros((m + 1, n + 1), dtype=int)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if words_S[i - 1] == words_A[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return float(dp[m][n] / n)


# --- Load everything at startup ---
print("Loading model...")
model = joblib.load(MODEL_PATH)
print(f"✓ Model loaded: {type(model).__name__} with {model.n_estimators} estimators")

sources = {}
for name, path in SOURCE_FILES.items():
    if os.path.exists(path):
        with open(path, 'r', encoding='latin-1', errors='ignore') as f:
            sources[name] = clean_text(f.read())
        print(f"✓ Loaded source: {name}")
    else:
        print(f"⚠ Source not found: {path}")

print(f"\n✓ Ready with {len(sources)} source documents.\n")


def predict(text, custom_source=None):
    cleaned = clean_text(text)
    words = cleaned.split()

    if len(words) < 5:
        return {
            "score": 0,
            "prediction": 0,
            "features": {"c_1": 0, "c_5": 0, "lcs_word": 0},
            "matched_source": "none",
            "sources_checked": 0,
        }

    # Build sources to check: custom source first if provided, then built-in
    check_sources = {}
    if custom_source and len(custom_source.strip()) > 10:
        check_sources["Custom Source"] = clean_text(custom_source)
    check_sources.update(sources)

    best_score = 0
    best_prediction = 0
    best_features = {"c_1": 0.0, "c_5": 0.0, "lcs_word": 0.0}
    best_source = "none"

    for source_name, source_text in check_sources.items():
        c_1 = calculate_containment(cleaned, source_text, 1)
        c_5 = calculate_containment(cleaned, source_text, 5)
        lcs = lcs_norm_word(cleaned, source_text)

        # Use the REAL model for prediction
        features = np.array([[c_1, c_5, lcs]])
        pred = int(model.predict(features)[0])

        # Probability-based score from the model
        proba = model.predict_proba(features)[0]
        # proba[1] = probability of being plagiarized (class 1)
        plag_probability = float(proba[1]) if len(proba) > 1 else float(pred)
        feature_score = int(round(plag_probability * 100))

        if feature_score > best_score:
            best_score = feature_score
            best_prediction = pred
            best_features = {
                "c_1": round(c_1, 4),
                "c_5": round(c_5, 4),
                "lcs_word": round(lcs, 4),
            }
            best_source = source_name

    return {
        "score": best_score,
        "prediction": best_prediction,
        "features": best_features,
        "matched_source": best_source,
        "sources_checked": len(check_sources),
    }


class PredictHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        """Handle CORS preflight"""
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path != "/predict":
            self.send_response(404)
            self.end_headers()
            return

        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length).decode("utf-8")

        try:
            data = json.loads(body)
            text = data.get("text", "")
            source_text = data.get("source_text", None)

            result = predict(text, custom_source=source_text)

            response = json.dumps(result)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(response.encode("utf-8"))
            print(f"→ Predicted: score={result['score']}%, source={result['matched_source']}")

        except Exception as e:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))

    def do_GET(self):
        if self.path == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"status": "ok", "sources": len(sources)}).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        # Cleaner logging
        pass


if __name__ == "__main__":
    PORT = 5001
    server = HTTPServer(("0.0.0.0", PORT), PredictHandler)
    server.socket.setsockopt(__import__('socket').SOL_SOCKET, __import__('socket').SO_REUSEADDR, 1)
    print(f"🚀 Plagiarism model server running at http://localhost:{PORT}")
    print(f"   POST /predict  → check text for plagiarism")
    print(f"   GET  /health   → health check\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        server.server_close()
