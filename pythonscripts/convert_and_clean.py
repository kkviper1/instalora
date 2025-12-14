import argparse
import json
import glob
import os
import sys
from collections import Counter


def fix_encoding(s):
    if not isinstance(s, str): return ""
    try:
        return s.encode('latin-1').decode('utf-8')
    except Exception:
        return s

def get_message_content(msg):
    content = msg.get('content', '')
    share_info = msg.get('share', {})
    if share_info and 'share_text' in share_info:
        clean_share_text = fix_encoding(share_info.get('share_text'))
        if clean_share_text: return clean_share_text

    content = fix_encoding(content)
    
    if "sent an attachment." in content: return None
    if content.startswith("Reacted ") or "to your message" in content: return None
    if msg.get('is_unsent_image_by_messenger_kid_parent') or "unsent a message" in content: return None
    if not content.strip(): return None
    if "आपके मैसेज  पर ❤️ रिएक्शन दिया" in content:
        return content.replace("आपके मैसेज  पर ❤️ रिएक्शन दिया","")

    return content


def scan_participants(input_dir):
    search_pattern = os.path.join(input_dir, "*.json")
    files = glob.glob(search_pattern)
    
    participant_counter = Counter()
    
    for file_path in files:
        if os.path.isdir(file_path): continue
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                
                participants = data.get('participants', [])
                for p in participants:
                    name = fix_encoding(p.get('name'))
                    if name:
                        participant_counter[name] += 1
                
                
                if not participants:
                    msgs = data.get('messages', [])[:50]
                    for m in msgs:
                        sender = fix_encoding(m.get('sender_name'))
                        if sender:
                            participant_counter[sender] += 1
        except Exception:
            pass

    
    most_common = [name for name, count in participant_counter.most_common(10)]
    print(json.dumps(most_common))


def process_chats(input_dir, output_file, my_name, assistant_name, time_threshold, min_turns):
    search_pattern = os.path.join(input_dir, "*.json")
    files = glob.glob(search_pattern)
    
    
    print(f"Config: User='{my_name}', Asst='{assistant_name}'", file=sys.stderr)

    all_messages = []
    for file_path in files:
        if os.path.isdir(file_path): continue
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                msgs = data.get('messages', [])
                all_messages.extend(msgs)
        except Exception: pass

    all_messages.sort(key=lambda x: x.get('timestamp_ms', 0))

    conversations = []
    current_convo = []
    last_timestamp = 0
    
    for msg in all_messages:
        timestamp = msg.get('timestamp_ms', 0)
        sender = fix_encoding(msg.get('sender_name', '')) 

        if last_timestamp == 0:
            hours_gap = 0
        else:
            hours_gap = (timestamp - last_timestamp) / (1000 * 60 * 60)

        if hours_gap > time_threshold and current_convo:
            if len(current_convo) >= min_turns:
                conversations.append(current_convo)
            current_convo = [] 

        role = None
        if sender == my_name:
            role = "user"
        elif sender == assistant_name:
            role = "assistant"
        
        if role is None: continue

        text = get_message_content(msg)
        if not text: continue

        if current_convo and current_convo[-1]['role'] == role:
            current_convo[-1]['content'] += f"\n{text}"
        else:
            current_convo.append({"role": role, "content": text})

        last_timestamp = timestamp

    if current_convo and len(current_convo) >= min_turns:
        conversations.append(current_convo)

    print(f"Total conversations extracted: {len(conversations)}", file=sys.stderr)
    
    with open(output_file, "w", encoding='utf-8') as f:
        json.dump(conversations, f, indent=2, ensure_ascii=False)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["scan", "process"], required=True)
    parser.add_argument("--input_dir", required=True)
    
    
    parser.add_argument("--output_file")
    parser.add_argument("--my_name")
    parser.add_argument("--assistant_name")
    parser.add_argument("--time_threshold", type=float, default=6.0)
    parser.add_argument("--min_turns", type=int, default=2)

    args = parser.parse_args()
    
    if args.mode == "scan":
        scan_participants(args.input_dir)
    else:
        if not args.output_file:
            print("Error: --output_file required for process mode", file=sys.stderr)
            sys.exit(1)
        process_chats(
            args.input_dir, 
            args.output_file, 
            args.my_name, 
            args.assistant_name, 
            args.time_threshold, 
            args.min_turns
        )
    
if __name__ == "__main__":
    main()