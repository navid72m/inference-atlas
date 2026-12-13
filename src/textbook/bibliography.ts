import type { Ref } from "./types";

export const references: Record<string, { title: string; authors: string; year: string; url: string; category: string; note: string }> = {
  cs336: { title:"Stanford CS336: Language Modeling from Scratch",authors:"Stanford University",year:"Course materials",url:"https://cs336.stanford.edu/",category:"Course",note:"Tokenizer, model construction, systems, and implementation assignments." },
  attention: { title:"Attention Is All You Need",authors:"Ashish Vaswani et al.",year:"NeurIPS 2017",url:"https://proceedings.neurips.cc/paper/2017/hash/3f5ee243547dee91fbd053c1c4a845aa-Abstract.html",category:"Research paper",note:"Introduces the Transformer for sequence transduction and specifies scaled dot-product attention." },
  bpe: { title:"Neural Machine Translation of Rare Words with Subword Units",authors:"Rico Sennrich, Barry Haddow, and Alexandra Birch",year:"ACL 2016",url:"https://aclanthology.org/P16-1162/",category:"Research paper",note:"Applies byte-pair merge operations to open-vocabulary machine translation." },
  sentencepiece: { title:"SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing",authors:"Taku Kudo and John Richardson",year:"EMNLP 2018 System Demonstrations",url:"https://aclanthology.org/D18-2012/",category:"Research paper",note:"Describes vocabulary-level BPE and unigram segmentation over normalized raw text." },
  tokenizerDocs: { title:"Tokenizer classes",authors:"Hugging Face",year:"Living documentation · accessed 2026-12-13",url:"https://huggingface.co/docs/transformers/main_classes/tokenizer",category:"Documentation",note:"Tokenizer interfaces, special tokens, padding, truncation, and chat templating." },
  chatTemplates: { title:"Writing a chat template",authors:"Hugging Face",year:"Living documentation · accessed 2026-12-13",url:"https://huggingface.co/docs/transformers/en/chat_templating_writing",category:"Documentation",note:"Jinja templates serialize role messages and special control tokens into model input." },
  llmSource: { title:"llama.cpp and ggml source tree",authors:"ggml-org",year:"Snapshot 196ccf48fc73ff16df8fed486071afba1ff71031 · 2026-12-13",url:"https://github.com/ggml-org/llama.cpp/tree/196ccf48fc73ff16df8fed486071afba1ff71031",category:"Source repository",note:"A pinned source snapshot identified for subsequent walkthrough research. Individual paths and call graphs remain unaudited." },
  vllmSource: { title:"vLLM source tree",authors:"vLLM contributors",year:"Snapshot fcdb8ddb8c0ef6007ed7740611302387bde3d7c6 · 2026-12-13",url:"https://github.com/vllm-project/vllm/tree/fcdb8ddb8c0ef6007ed7740611302387bde3d7c6",category:"Source repository",note:"Current V1 snapshot identified. Detailed files and call graphs remain unaudited." },
  mlxSource: { title:"MLX-LM source tree",authors:"Apple MLX contributors",year:"Snapshot ba37bdb78c9990b248a22a3b9994eb30722ace08 · 2026-12-13",url:"https://github.com/ml-explore/mlx-lm/tree/ba37bdb78c9990b248a22a3b9994eb30722ace08",category:"Source repository",note:"Pinned snapshot identified. Detailed files and call graphs remain unaudited." },
  transformersSource: { title:"Transformers source tree",authors:"Hugging Face contributors",year:"Snapshot 3924b12e5eb50c905ddbca311c829b31e8b2707b · 2026-12-13",url:"https://github.com/huggingface/transformers/tree/3924b12e5eb50c905ddbca311c829b31e8b2707b",category:"Source repository",note:"Pinned snapshot identified. Detailed source walkthrough remains unaudited." },
  hfLlama: { title:"Llama model implementation",authors:"Hugging Face contributors",year:"Pinned Transformers source · 3924b12e5eb50c905ddbca311c829b31e8b2707b",url:"https://github.com/huggingface/transformers/blob/3924b12e5eb50c905ddbca311c829b31e8b2707b/src/transformers/models/llama/modeling_llama.py",category:"Source code",note:"Prospective version-pinned source link. Code-level claims need line-by-line audit before publication." },
  llamaConfig: { title:"Llama configuration",authors:"Hugging Face model maintainers",year:"Model card and configuration must be selected per checkpoint",url:"https://huggingface.co/models?search=llama",category:"Model configuration",note:"No single Llama family configuration is implied. A specific checkpoint and revision must be pinned for examples." },
  flashattention: { title:"FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning",authors:"Tri Dao",year:"2023",url:"https://arxiv.org/abs/2307.08691",category:"Research paper",note:"Tiled exact attention, increased parallelism, and reduced non-matmul work." },
  pagedattention: { title:"Efficient Memory Management for Large Language Model Serving with PagedAttention",authors:"Woosuk Kwon et al.",year:"SOSP 2023",url:"https://arxiv.org/abs/2309.06180",category:"Research paper",note:"Virtual-memory-inspired blocks for KV cache management in serving." },
  roofline: { title:"Roofline: An Insightful Visual Performance Model for Multicore Architectures",authors:"Samuel Williams, Andrew Waterman, and David Patterson",year:"Communications of the ACM 2009",url:"https://doi.org/10.1145/1498765.1498785",category:"Research paper",note:"Relates attainable compute throughput to arithmetic intensity and machine balance." },
  rmsnorm: { title:"Root Mean Square Layer Normalization",authors:"Biao Zhang and Rico Sennrich",year:"NeurIPS 2019",url:"https://arxiv.org/abs/1910.07467",category:"Research paper",note:"Normalization without subtracting the mean." },
  rope: { title:"RoFormer: Enhanced Transformer with Rotary Position Embedding",authors:"Jianlin Su et al.",year:"Neurocomputing 2024 · preprint 2021",url:"https://arxiv.org/abs/2104.09864",category:"Research paper",note:"Rotary transformations encode positions into query-key interactions." },
  gqa: { title:"GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints",authors:"Joshua Ainslie et al.",year:"EMNLP 2023",url:"https://arxiv.org/abs/2305.13245",category:"Research paper",note:"Intermediate KV-head sharing between multi-head and multi-query attention." },
  cuda: { title:"CUDA C++ Programming Guide",authors:"NVIDIA",year:"Living documentation · accessed 2026-12-13",url:"https://docs.nvidia.com/cuda/cuda-c-programming-guide/",category:"Documentation",note:"NVIDIA execution and memory programming model. Terminology is vendor-specific." },
  metal: { title:"Metal documentation",authors:"Apple",year:"Living documentation · accessed 2026-12-13",url:"https://developer.apple.com/metal/",category:"Documentation",note:"Apple GPU programming API and its execution model." },
  mlx: { title:"Unified Memory",authors:"MLX documentation",year:"Living documentation · accessed 2026-12-13",url:"https://ml-explore.github.io/mlx/build/html/usage/unified_memory.html",category:"Documentation",note:"MLX arrays can be shared between CPU and GPU in unified memory systems." },
  ggufSpec: { title:"GGUF file format specification",authors:"ggml-org",year:"Living specification · accessed 2026-12-13",url:"https://github.com/ggml-org/ggml/blob/master/docs/gguf.md",category:"Format specification",note:"Use a commit-specific URL before describing a byte layout." },
  numpy: { title:"NumPy linear algebra",authors:"NumPy contributors",year:"Living documentation · accessed 2026-12-13",url:"https://numpy.org/doc/stable/reference/routines.linalg.html",category:"Documentation",note:"Executable reference operations for small teaching examples." },
  pytorchLinear: { title:"torch.nn.Linear",authors:"PyTorch contributors",year:"Living documentation · accessed 2026-12-13",url:"https://pytorch.org/docs/stable/generated/torch.nn.Linear.html",category:"Documentation",note:"Shape convention and learned affine transformation used by a common framework API." },
};

export const chapterReferences: Record<string,string[]> = {
  "01-language-model":["cs336","attention"],
  "02-tokenization":["bpe","sentencepiece","tokenizerDocs","chatTemplates","cs336"],
  "03-mathematical-foundations":["cs336","numpy"],
  "04-neural-networks":["cs336","pytorchLinear"],
  "07-self-attention":["attention","cs336"],
  "10-positional-information":["rope"],
  "12-residuals-normalization":["rmsnorm"],
  "09-multi-head-attention":["gqa"],
};

export const researchedReferences: Ref[] = Object.entries(references).map(([id,ref])=>({id,label:`${ref.authors} · ${ref.title}` }));
export const sourceStatus = {
  consulted: ["attention", "bpe", "sentencepiece", "cs336", "tokenizerDocs", "chatTemplates"],
  discovered: ["numpy", "pytorchLinear", "llmSource", "vllmSource", "mlxSource", "transformersSource"],
  queued: ["rope", "rmsnorm", "gqa", "flashattention", "pagedattention", "roofline", "cuda", "metal", "mlx", "ggufSpec"],
} as const;
