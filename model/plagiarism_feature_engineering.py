import pandas as pd
import numpy as np
import os
from sklearn.feature_extraction.text import CountVectorizer
import string
import random

# ===============================
# 1. Convert Categories
# ===============================

def num_cat(x):
    if x == 'non':
        return 0
    elif x == 'heavy':
        return 1
    elif x == 'light':
        return 2
    elif x == 'cut':
        return 3
    elif x == 'orig':
        return -1

def col_class(x):
    if x == 'non':
        return 0
    elif x in ['heavy', 'light', 'cut']:
        return 1
    elif x == 'orig':
        return -1

def numerical_dataframe(csv_file):
    df = pd.read_csv(csv_file)
    df['Category'] = df['Category'].apply(num_cat)
    df['Class'] = df['Category'].apply(
        lambda x: 0 if x == 0 else (1 if x > 0 else -1)
    )
    return df


# ===============================
# 2. Text Processing
# ===============================

def clean_text(text):
    text = text.lower()
    text = text.translate(str.maketrans('', '', string.punctuation))
    return text

def create_text_column(df, data_dir):
    texts = []
    for file in df['File']:
        with open(os.path.join(data_dir, file), 'r', encoding='latin-1', errors='ignore') as f:
            text = f.read()
            texts.append(clean_text(text))
    df['Text'] = texts
    return df


# ===============================
# 3. Containment Feature
# ===============================

def containment(ngram_array):
    intersection = np.sum(np.amin(ngram_array, axis=0))
    answer_cnt = np.sum(ngram_array[0])
    return intersection / answer_cnt if answer_cnt != 0 else 0

def calculate_containment(df, n, answer_filename):
    task = df[df['File'] == answer_filename]['Task'].values[0]
    source_filename = 'orig_task' + task + '.txt'

    answer_text = df[df['File'] == answer_filename]['Text'].values[0]
    source_text = df[df['File'] == source_filename]['Text'].values[0]

    vectorizer = CountVectorizer(ngram_range=(n, n))
    ngrams = vectorizer.fit_transform([answer_text, source_text])
    ngram_array = ngrams.toarray()

    return containment(ngram_array)


# ===============================
# 4. Longest Common Subsequence
# ===============================

def lcs_norm_word(answer_text, source_text):
    words_A = answer_text.split()
    words_S = source_text.split()

    m = len(words_S)
    n = len(words_A)

    dp = np.zeros((m+1, n+1), dtype=int)

    for i in range(1, m+1):
        for j in range(1, n+1):
            if words_S[i-1] == words_A[j-1]:
                dp[i][j] = dp[i-1][j-1] + 1
            else:
                dp[i][j] = max(dp[i-1][j], dp[i][j-1])

    lcs_val = dp[m][n]
    return lcs_val / n if n != 0 else 0


# ===============================
# 5. Create All Features
# ===============================

def create_features(df, ngram_range):
    features = []

    for n in ngram_range:
        column = []
        for i in df.index:
            if df.loc[i, 'Category'] > -1:
                file = df.loc[i, 'File']
                column.append(calculate_containment(df, n, file))
            else:
                column.append(-1)
        features.append(column)

    # LCS feature
    lcs_values = []
    for i in df.index:
        if df.loc[i, 'Category'] > -1:
            answer_text = df.loc[i, 'Text']
            task = df.loc[i, 'Task']
            source_row = df[(df['Class'] == -1) & (df['Task'] == task)]
            source_text = source_row['Text'].values[0]
            lcs_values.append(lcs_norm_word(answer_text, source_text))
        else:
            lcs_values.append(-1)

    features.append(lcs_values)

    columns = ['c_' + str(n) for n in ngram_range] + ['lcs_word']
    features_df = pd.DataFrame(np.array(features).T, columns=columns)

    return features_df


# ===============================
# 6. Train-Test Split
# ===============================

def split_train_test(df, test_ratio=0.25, seed=1):
    random.seed(1)
    np.random.seed(1)
    df['Datatype'] = 'train'

    for task in df['Task'].unique():
        task_rows = df[(df['Task'] == task) & (df['Category'] > -1)]
        indices = list(task_rows.index)
        random.shuffle(indices)

        split_point = int(len(indices) * test_ratio)
        test_indices = indices[:split_point]

        df.loc[test_indices, 'Datatype'] = 'test'

    df.loc[df['Category'] == -1, 'Datatype'] = 'orig'
    return df


# ===============================
# 7. Save CSV
# ===============================

def make_csv(x, y, filename):
    df = pd.concat([pd.DataFrame(y), pd.DataFrame(x)], axis=1)
    df.to_csv(filename, header=False, index=False)
    print(f"{filename} saved successfully.")


# ===============================
# MAIN EXECUTION
# ===============================

if __name__ == "__main__":

    data_dir = "data"
    csv_file = os.path.join(data_dir, "file_information.csv")

    # Step 1
    df = numerical_dataframe(csv_file)

    # Step 2
    df = create_text_column(df, data_dir)

    # Step 3
    df = split_train_test(df)

    # Step 4
    ngram_range = range(1, 6)
    features_df = create_features(df, ngram_range)

    # Select features
    selected_features = ['c_1', 'c_5', 'lcs_word']

    final_df = pd.concat([df, features_df], axis=1)

    train_df = final_df[final_df['Datatype'] == 'train']
    test_df = final_df[final_df['Datatype'] == 'test']

    train_x = train_df[selected_features].values
    train_y = train_df['Class'].values

    test_x = test_df[selected_features].values
    test_y = test_df['Class'].values

    make_csv(train_x, train_y, "train.csv")
    make_csv(test_x, test_y, "test.csv")

    print("Feature engineering complete.")