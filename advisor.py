"""Offline inference over stdin. MLX needs Apple Silicon."""
import sys, json, os
from pathlib import Path
os.environ["HF_HUB_OFFLINE"]="1"
from mlx_lm import load, generate

def advise(messages):
    model, tokenizer = load(str(Path(__file__).resolve().parents[2]/"work/model"))
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True, enable_thinking=False)
    answer = generate(model, tokenizer, prompt=prompt, max_tokens=20, verbose=False)
    print(json.dumps(answer.split("</think>")[-1].strip()))

if __name__ == "__main__":
    advise(json.load(sys.stdin))
