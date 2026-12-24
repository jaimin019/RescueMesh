#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p ../../work
cd ../../work
uv venv --allow-existing ai --python 3.13
uv pip install --python ai/bin/python mlx-lm==0.32.2
HF_HUB_DISABLE_XET=1 HF_HUB_DOWNLOAD_TIMEOUT=180 HF_HOME="$PWD/hf" ai/bin/python -c "from huggingface_hub import snapshot_download; snapshot_download('mlx-community/Qwen3-1.7B-4bit',revision='3b1b1768f8f8cf8351c712464f906e86c2b8269e',local_dir='model',allow_patterns=['*.json','*.txt','*.safetensors'])"
