***

# 📸 InstaLoRA

**Turn your Instagram & Messenger chat history into a fine-tuned LLM.**

InstaLoRA is a privacy-first, local GUI studio that allows you to easily convert raw social media JSON exports into AI-ready datasets and fine-tune Large Language Models (LLMs) like Llama-3 and Mistral using **Unsloth**.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Tech](https://img.shields.io/badge/Built%20With-Next.js%20%7C%20Python%20%7C%20Unsloth-black)
![Status](https://img.shields.io/badge/Status-Beta-orange)

## ✨ Features

*   **🔒 100% Local & Private:** Your personal chat data never leaves your machine. All processing and training happen on your localhost.
*   **🧠 Intelligent Parsing:** Automatically detects chat participants, handles "mojibake" encoding errors, removes system messages (reactions, unsent messages), and groups chats into conversations based on time gaps.
*   **⚡ Powered by Unsloth:** Uses Unsloth AI for 2x faster training and 60% less memory usage compared to standard HuggingFace trainers.
*   **🛠️ Wizard-Style Workflow:**
    *   **Scan Mode:** Auto-detects user and assistant names from your files.
    *   **Configurable:** Adjust conversation timeout thresholds and minimum turn counts.
*   **🖥️ Real-time Training UI:** Watch your loss curves and training logs stream directly to the web interface.
*   **🌑 Modern Dark Mode:** A beautiful, eye-friendly interface built with Tailwind CSS.

---

## ⚙️ Prerequisites

To run InstaLoRA, you need the following installed on your machine:

1.  **Node.js 18+** (for the Frontend/API).
2.  **Python 3.10+** (for the Backend logic).
3.  **NVIDIA GPU** (Required for the *Training* tab. The *Dataset* tab works on CPU).
    *   *Note: On Windows, use WSL2 for the best Unsloth compatibility.*

---

## 🚀 Installation Guide

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/instalora.git
cd instalora
```

### 2. Install Frontend Dependencies
```bash
npm install
```

### 3. Set up the Python Environment (Crucial)
InstaLoRA relies on a specific Python environment to handle Unsloth dependencies.

**Windows:**
```bash
# Create virtual env
python -m venv venv

# Activate it
.\venv\Scripts\activate

# Install dependencies
pip install unsloth "xformers<0.0.26" "trl<0.9.0" peft accelerate bitsandbytes
```

**Mac / Linux / WSL:**
```bash
# Create virtual env
python3 -m venv venv

# Activate it
source venv/bin/activate

# Install dependencies
pip install unsloth "xformers<0.0.26" "trl<0.9.0" peft accelerate bitsandbytes
```

### 4. Configure Environment Path
Create a file named `.env.local` in the root directory to tell the app where your virtual environment is.

**Windows:**
```env
# .env.local
PYTHON_PATH=./venv/Scripts/python.exe
```

**Mac / Linux / WSL:**
```env
# .env.local
PYTHON_PATH=./venv/bin/python
```

---

## 🏃‍♂️ Usage

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

### Tab 1: Prepare Dataset 📂
1.  **Request Data:** Download your information from Instagram ("Your Activity" -> "Download Your Information" -> Select "JSON" format).
2.  **Upload:** In InstaLoRA, select all `message_*.json` files from your export.
3.  **Scan:** The app will analyze the files and auto-suggest the "User" (You) and the "Assistant" (The person you want the AI to mimic).
4.  **Configure:**
    *   *Time Gap:* How many hours of silence before a new conversation "session" starts.
    *   *Min Turns:* Filter out short "Hi" -> "Hi" conversations.
5.  **Generate:** Download the `instagram_finetune_dataset.json` file.

### Tab 2: Train LoRA 🧠
1.  **Select Model:** Choose a base model (e.g., `unsloth/llama-3-8b-bnb-4bit`).
2.  **Upload Dataset:** Upload the JSON file you generated in Tab 1.
3.  **Hyperparameters:**
    *   *Rank (r):* Higher = smarter but heavier (default 16).
    *   *Alpha:* usually equal to Rank (default 16).
4.  **Start Training:** The logs will stream in the terminal window. Once finished, the LoRA adapters are saved to `temp_training/uuid/lora_model`.

---

## 📂 Project Structure

```
instalora/
├── app/
│   ├── api/             # Backend endpoints (Upload, Scan, Generate, Train)
│   ├── components/      # React UI components (DatasetBuilder, TrainLoRA)
│   ├── utils/           # Helper scripts (Python path detector)
│   └── page.tsx         # Main Landing & Tabs
├── public/              # Static assets
├── pythonscripts/       # Python Logic
│   ├── convert_and_clean.py  # JSON parsing & cleaning logic
│   └── train_lora.py    # Unsloth training script
├── temp_uploads/        # Temporary storage for processing
├── .env.local           # Config for Python path
└── package.json
```

## 🛠️ Troubleshooting

**"Python not found" or "Module not found"**
*   Ensure you created the `venv` folder in the root directory.
*   Check that `.env.local` points to the correct executable path.

**Training crashes immediately**
*   Ensure you have an NVIDIA GPU available.
*   If using Windows, ensure you have installed the CUDA Toolkit.
*   Check the on-screen console for specific Python Tracebacks.

**Encoding issues (weird characters like Ã©)**
*   Instagram exports often have "mojibake" encoding (Latin-1 vs UTF-8). The `convert_and_clean.py` script includes a `fix_encoding` function specifically designed to fix this automatically.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgements

*   [Unsloth AI](https://github.com/unslothai/unsloth) for making LLM fine-tuning accessible and fast.
*   [Next.js](https://nextjs.org/) for the framework.
*   [Lucide](https://lucide.dev/) for the icons.