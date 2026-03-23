import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix
import joblib

# -----------------------------
# Load training data
# -----------------------------
train_data = pd.read_csv("train.csv", header=None)

train_y = train_data.iloc[:, 0]
train_x = train_data.iloc[:, 1:]

# -----------------------------
# Train model
# -----------------------------
model = RandomForestClassifier(
    n_estimators=200,
    random_state=1
)
model.fit(train_x, train_y)

# -----------------------------
# Load test data
# -----------------------------
test_data = pd.read_csv("test.csv", header=None)

test_y = test_data.iloc[:, 0]
test_x = test_data.iloc[:, 1:]

# -----------------------------
# Predict
# -----------------------------
predictions = model.predict(test_x)

# -----------------------------
# Evaluate
# -----------------------------
accuracy = accuracy_score(test_y, predictions)
cm = confusion_matrix(test_y, predictions)

print("Accuracy:", accuracy)
print("Confusion Matrix:\n", cm)

# -----------------------------
# Save model (optional)
# -----------------------------
joblib.dump(model, "plagiarism_model.pkl")

print("Model saved as plagiarism_model.pkl")