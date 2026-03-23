import os
import zipfile
import requests
import pandas as pd
import matplotlib.pyplot as plt

# -----------------------------
# 1. Download dataset (if not already downloaded)
# -----------------------------
url = "https://s3.amazonaws.com/video.udacity-data.com/topher/2019/January/5c4147f9_data/data.zip"
zip_filename = "data.zip"

if not os.path.exists("data"):
    print("Downloading dataset...")
    r = requests.get(url)
    with open(zip_filename, "wb") as f:
        f.write(r.content)

    print("Extracting dataset...")
    with zipfile.ZipFile(zip_filename, 'r') as zip_ref:
        zip_ref.extractall()

    print("Dataset ready.\n")
else:
    print("Dataset already exists.\n")


# -----------------------------
# 2. Load CSV
# -----------------------------
csv_file = "data/file_information.csv"
plagiarism_df = pd.read_csv(csv_file)

print("First 10 rows:")
print(plagiarism_df.head(10))
print()

print("Dataset shape:", plagiarism_df.shape)
print()


# -----------------------------
# 3. Basic Stats
# -----------------------------
print("Number of files:", plagiarism_df.shape[0])
print("Unique tasks:", plagiarism_df['Task'].unique())
print("Unique categories:", plagiarism_df['Category'].unique())
print()


# -----------------------------
# 4. Distribution Analysis
# -----------------------------

# Task counts
counts_per_task = plagiarism_df.groupby(['Task']).size().reset_index(name="Counts")
print("Counts per Task:")
print(counts_per_task)
print()

# Category counts
counts_per_category = plagiarism_df.groupby(['Category']).size().reset_index(name="Counts")
print("Counts per Category:")
print(counts_per_category)
print()

# Task + Category
counts_task_category = plagiarism_df.groupby(['Task', 'Category']).size().reset_index(name="Counts")
print("Task & Category Combination:")
print(counts_task_category)
print()


# -----------------------------
# 5. Plot Distribution
# -----------------------------
group = ['Task', 'Category']
counts = plagiarism_df.groupby(group).size().reset_index(name="Counts")

plt.figure(figsize=(10, 5))
plt.bar(range(len(counts)), counts['Counts'])
plt.title("Task & Category Distribution")
plt.xlabel("Index")
plt.ylabel("Counts")
plt.show()