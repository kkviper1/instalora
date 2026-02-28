import argparse
import sys
import os
import json
from unsloth import FastLanguageModel
from datasets import Dataset
from trl import SFTTrainer
from transformers import TrainingArguments, TrainerCallback

# Chat template for converting [{"role":"user","content":"..."}, ...] to a single "text" string.
USER_TOKEN = "<|user|>"
ASSISTANT_TOKEN = "<|assistant|>"


def conversations_to_text_format(conversations):
    """Convert InstaLoRA conversation format (list of {role, content}) to a single text string for SFT."""
    parts = []
    for turn in conversations:
        role = turn.get("role", "")
        content = (turn.get("content") or "").strip()
        if not content:
            continue
        if role == "user":
            parts.append(f"{USER_TOKEN}\n{content}")
        elif role == "assistant":
            parts.append(f"{ASSISTANT_TOKEN}\n{content}")
    return "\n".join(parts) if parts else None


def load_training_dataset(dataset_path):
    """
    Load dataset from JSON produced by convert_and_clean.py (array of conversations)
    or from JSONL/JSON with a "text" column. Converts to Dataset with "text" field for SFTTrainer.
    """
    with open(dataset_path, "r", encoding="utf-8") as f:
        raw = json.load(f)

    texts = []
    if isinstance(raw, list):
        if len(raw) == 0:
            return Dataset.from_dict({"text": []})
        first = raw[0]
        if isinstance(first, list) and first and isinstance(first[0], dict) and "role" in first[0]:
            # InstaLoRA format: [[{role, content}, ...], ...]
            for conv in raw:
                text = conversations_to_text_format(conv)
                if text:
                    texts.append(text)
        elif isinstance(first, dict) and "text" in first:
            # Already has "text" column
            texts = [row["text"] for row in raw if row.get("text")]
        else:
            raise ValueError("Unsupported JSON structure: expected array of conversations or list of {text} objects.")
    else:
        raise ValueError("Dataset JSON must be a root-level array.")

    if not texts:
        raise ValueError("No valid conversations found in the dataset.")
    return Dataset.from_dict({"text": texts})


class StreamLogCallback(TrainerCallback):
    def on_log(self, args, state, control, logs=None, **kwargs):
        if logs:
            
            
            print(f"LOG:{json.dumps(logs)}", flush=True)

def train(dataset_path, model_name, output_dir, r, alpha, max_steps):
    print("LOG:{\"status\": \"Loading model...\"}", flush=True)
    
    max_seq_length = 2048
    dtype = None 
    load_in_4bit = True 

    
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=model_name,
        max_seq_length=max_seq_length,
        dtype=dtype,
        load_in_4bit=load_in_4bit,
    )

    
    model = FastLanguageModel.get_peft_model(
        model,
        r=r,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj",
                        "gate_proj", "up_proj", "down_proj",],
        lora_alpha=alpha,
        lora_dropout=0, 
        bias="none",    
        use_gradient_checkpointing="unsloth", 
        random_state=3407,
        use_rslora=False,  
        loftq_config=None, 
    )

    
    
    try:
        dataset = load_training_dataset(dataset_path)
    except Exception as e:
        print(f"LOG:{{\"error\": \"Failed to load dataset: {str(e)}\"}}", flush=True)
        sys.exit(1)

    print("LOG:{\"status\": \"Dataset loaded. Starting training...\"}", flush=True)

    
    training_args = TrainingArguments(
        per_device_train_batch_size=2,
        gradient_accumulation_steps=4,
        warmup_steps=5,
        max_steps=max_steps, 
        learning_rate=2e-4,
        fp16=not torch.cuda.is_bf16_supported(),
        bf16=torch.cuda.is_bf16_supported(),
        logging_steps=1,
        output_dir=output_dir,
        optim="adamw_8bit",
        seed=3407,
    )

    trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=dataset,
        dataset_text_field="text", 
        max_seq_length=max_seq_length,
        dataset_num_proc=2,
        args=training_args,
        callbacks=[StreamLogCallback()] 
    )

    
    trainer_stats = trainer.train()

    print("LOG:{\"status\": \"Training complete. Saving model...\"}", flush=True)
    
    
    model.save_pretrained(os.path.join(output_dir, "lora_model"))
    tokenizer.save_pretrained(os.path.join(output_dir, "lora_model"))
    
    print("LOG:{\"status\": \"Model saved successfully!\"}", flush=True)

if __name__ == "__main__":
    import torch 
    
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset_path", required=True)
    parser.add_argument("--model_name", required=True)
    parser.add_argument("--output_dir", required=True)
    parser.add_argument("--r", type=int, default=16)
    parser.add_argument("--alpha", type=int, default=16)
    parser.add_argument("--max_steps", type=int, default=60)
    args = parser.parse_args()

    train(args.dataset_path, args.model_name, args.output_dir, args.r, args.alpha, args.max_steps)