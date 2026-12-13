import type { CatalogChapter } from "./types";

type RawChapter = [string, string, string[], string[], ("complete" | "partial" | "planned")?, string[]?];
type Module = { volume: 1 | 2 | 3; number: number; title: string; chapters: RawChapter[] };
const modules: Module[] = [
 {volume:1,number:1,title:"Foundations of language modeling",chapters:[
  ["What is a language model?","language-model",[],["probability","autoregressive","cross-entropy","perplexity"],"complete",["Factor a sequence into conditional next-token probabilities.","Calculate sequence negative log-likelihood and perplexity.","Separate a training objective from a claim about model intent."]],
  ["Tokenization","tokenization",["01-language-model"],["unicode","bytes","BPE","WordPiece","Unigram","chat template"],"complete",["Trace text through Unicode, bytes, vocabulary pieces, and IDs.","Compare the main subword segmentation objectives.","Explain why model and tokenizer must agree."]],
  ["Mathematical foundations","mathematical-foundations",[],["scalar","vector","matrix","tensor","shape","dot product","broadcasting"],"complete",["Read a tensor shape and count elements.","Calculate dot products and small matrix products.","Estimate the work in dense matrix multiplication."]],
  ["Neural network fundamentals","neural-networks",["03-mathematical-foundations"],["parameter","activation","linear layer","MLP","forward pass","gradient"],"complete",["Distinguish persistent parameters from input-dependent activations.","Trace a small multilayer perceptron forward pass.","Explain which training computations inference omits."]]
 ]},
 {volume:1,number:2,title:"Representations and attention",chapters:[
  ["Embeddings","embeddings",["02-tokenization","03-mathematical-foundations"],["embedding table","lookup","hidden state","weight tying"],"partial"],
  ["The problem of context","context",["05-embeddings"],["ambiguity","RNN","LSTM","attention","sequence"],"partial"],
  ["Self-attention from intuition to mathematics","self-attention",["03-mathematical-foundations","04-neural-network-fundamentals","05-embeddings"],["QKV","scaled dot product","softmax","weighted sum","shapes"],"partial"],
  ["Attention masks","attention-masks",["07-self-attention"],["causal mask","padding mask","cross-attention","sliding window"],"partial"],
  ["Multi-head and grouped attention","multi-head-attention",["07-self-attention"],["MHA","MQA","GQA","MLA","KV heads","cache"],"partial"],
  ["Positional information","positional-information",["07-self-attention"],["sinusoidal","relative position","ALiBi","RoPE","context extension"],"partial"]
 ]},
 {volume:1,number:3,title:"Complete transformer architecture",chapters:[
  ["Feed-forward networks","feed-forward-networks",["04-neural-network-fundamentals"],["ReLU","GELU","SiLU","GLU","SwiGLU","parameters"]],
  ["Residual connections and normalization","residuals-normalization",["04-neural-network-fundamentals","11-feed-forward-networks"],["residual stream","LayerNorm","RMSNorm","pre-norm"]],
  ["Building a transformer block","transformer-block",["07-self-attention","10-positional-information","11-feed-forward-networks","12-residual-connections-and-normalization"] , ["Llama","pre-normalized","forward pass","FLOPs"]],
  ["From blocks to a language model","language-model-architecture",["13-building-a-transformer-block"],["depth","hidden dimension","LM head","logits","parameter count"]],
  ["Transformer architecture families","architecture-families",["13-building-a-transformer-block","14-from-blocks-to-a-language-model"],["encoder","decoder","encoder-decoder","dense","hybrid","model configuration"]],
  ["Mixture-of-Experts","mixture-of-experts",["11-feed-forward-networks","14-from-blocks-to-a-language-model"],["router","top-k","experts","active parameters","expert parallelism"]],
  ["Text generation","text-generation",["01-language-model","14-from-blocks-to-a-language-model"],["logits","temperature","top-k","top-p","min-p","EOS","chat template"]],
  ["Implement a transformer from scratch","implement-transformer",["02-tokenization","03-mathematical-foundations","07-self-attention","10-positional-information","11-feed-forward-networks"],["NumPy","decoder","RMSNorm","RoPE","sampling"]]
 ]},
 {volume:2,number:4,title:"The inference lifecycle",chapters:[
  ["What an inference engine does","inference-engine",["13-building-a-transformer-block","18-implement-a-transformer-from-scratch"],["model loading","graph","backend","runtime state","sampling"]],
  ["Prefill and decode","prefill-decode",["13-building-a-transformer-block","19-what-an-inference-engine-does"],["GEMM","GEMV","TTFT","ITL","arithmetic intensity"]],
  ["KV cache fundamentals","kv-cache",["07-self-attention","20-prefill-and-decode"],["keys","values","cache memory","context length"]],
  ["Advanced KV cache management","kv-cache-management",["21-kv-cache-fundamentals"],["paging","blocks","prefix cache","eviction","offload"]]
 ]},
 {volume:2,number:5,title:"Computer architecture for inference engineers",chapters:[
  ["CPU architecture","cpu-architecture",["03-mathematical-foundations"],["SIMD","NEON","AVX","cache line","NUMA"]],
  ["GPU architecture","gpu-architecture",["03-mathematical-foundations","23-cpu-architecture"],["warps","blocks","shared memory","occupancy","tensor cores"]],
  ["Apple Silicon","apple-silicon",["23-cpu-architecture","24-gpu-architecture","26-memory-hierarchy"],["unified memory","Metal","MLX","M2","paging"]],
  ["Memory hierarchy","memory-hierarchy",["20-prefill-and-decode","23-cpu-architecture","24-gpu-architecture"],["registers","cache","RAM","VRAM","SSD","locality"]],
  ["Operating-system memory management","os-memory",["26-memory-hierarchy"],["virtual memory","page faults","mmap","pread","page cache","swap"]]
 ]},
 {volume:2,number:6,title:"Kernels and numerical computation",chapters:[
  ["GEMM and GEMV","gemm-gemv",["03-mathematical-foundations"],["matrix multiplication","tiling","blocking","FLOPs"]],
  ["CPU kernel optimization","cpu-kernels",["23-cpu-architecture","28-gemm-and-gemv"],["NEON","SIMD","alignment","false sharing"]],
  ["GPU kernel optimization","gpu-kernels",["24-gpu-architecture","28-gemm-and-gemv"],["CUDA","Metal","Triton","fusion","register pressure"]],
  ["Computation graphs","computation-graphs",["19-what-an-inference-engine-does","28-gemm-and-gemv"],["graph node","scheduling","buffer reuse","fusion"]],
  ["FlashAttention","flash-attention",["07-self-attention","20-prefill-and-decode","24-gpu-architecture"],["online softmax","tiling","I/O complexity","attention memory"]]
 ]},
 {volume:2,number:7,title:"Model compression and quantization",chapters:[
  ["Numerical representations","numerical-representations",["03-mathematical-foundations"],["FP32","FP16","BF16","FP8","INT8","INT4"]],
  ["Quantization fundamentals","quantization",["33-numerical-representations","28-gemm-and-gemv"],["scale","zero point","group quantization","rounding error"]],
  ["Modern quantization methods","quantization-methods",["34-quantization-fundamentals"],["GPTQ","AWQ","SmoothQuant","LLM.int8","FP8"]],
  ["GGUF quantization formats","gguf-formats",["34-quantization-fundamentals","52-ggml-tensors"],["Q4_0","Q4_K","block","metadata","importance matrix"]],
  ["Quantization and actual performance","quantization-performance",["20-prefill-and-decode","35-modern-quantization-methods","36-gguf-quantization-formats"],["dequantization","bandwidth","kernel support","quality"]]
 ]},
 {volume:2,number:8,title:"Inference performance engineering",chapters:[
  ["Performance metrics","performance-metrics",["20-prefill-and-decode"],["TTFT","ITL","P50","P95","goodput","energy"]],
  ["Compute-bound versus memory-bound inference","roofline",["20-prefill-and-decode","26-memory-hierarchy","28-gemm-and-gemv"],["FLOP/s","bandwidth","roofline","bounds"]],
  ["Profiling and bottleneck analysis","profiling",["38-performance-metrics","39-compute-memory-bound"],["baseline","profiler","uncertainty","regression"]],
  ["Amdahl's law and optimization","amdahl",["38-performance-metrics","40-profiling"],["critical path","speedup","overlap"]],
  ["Memory-constrained and out-of-core inference","out-of-core",["22-advanced-kv-cache","27-operating-system-memory","39-compute-memory-bound"],["mmap","SSD","prefetch","LRU","working set"]]
 ]},
 {volume:2,number:9,title:"Production inference serving",chapters:[
  ["Batching and scheduling","scheduling",["20-prefill-and-decode","21-kv-cache-fundamentals","38-performance-metrics"],["continuous batching","queue","chunked prefill","fairness"]],
  ["PagedAttention and prefix caching","pagedattention",["22-advanced-kv-cache-management","43-batching-and-scheduling"],["block table","prefix sharing","copy-on-write","eviction"]],
  ["Speculative decoding","speculative-decoding",["17-text-generation","38-performance-metrics"],["draft model","acceptance","sampling correctness"]],
  ["Distributed inference","distributed-inference",["24-gpu-architecture","43-batching-and-scheduling"],["tensor parallel","pipeline parallel","expert parallel","disaggregation"]],
  ["Production reliability and observability","production-reliability",["43-batching-and-scheduling","38-performance-metrics"],["streaming","backpressure","cancellation","metrics"]]
 ]},
 {volume:3,number:10,title:"Understanding llama.cpp",chapters:[
  ["llama.cpp architecture overview","llama-architecture",["19-what-an-inference-engine-does"],["ggml","GGUF","backend","context","server"]],
  ["GGUF and model loading","gguf-loading",["27-operating-system-memory","03-mathematical-foundations"],["metadata","tensor descriptors","mmap","buffer placement"]],
  ["ggml tensor internals","ggml-tensors",["03-mathematical-foundations","34-quantization-fundamentals"],["strides","type","view","buffer","block format"]],
  ["Transformer graph construction","llama-graph",["13-building-a-transformer-block","31-computation-graphs"],["model graph","architecture builder","attention"]],
  ["ggml backend architecture","ggml-backends",["31-computation-graphs","51-transformer-graph"],["backend scheduler","buffer type","graph partition"]],
  ["CPU and quantized kernels in ggml","ggml-cpu-kernels",["29-cpu-kernel-optimization","36-gguf-quantization-formats"],["dispatch","dot product","NEON","AVX"]],
  ["Metal backend internals","metal-backend",["25-apple-silicon","30-gpu-kernel-optimization"],["Metal","command buffer","pipeline","sync"]],
  ["KV cache implementation","llama-kv-cache",["22-advanced-kv-cache-management","52-transformer-graph"],["cache update","sequence","position"]],
  ["Decode and inference execution","llama-decode",["19-what-an-inference-engine-does","52-transformer-graph"],["batch","logits","sampling","decode"]],
  ["llama-server internals","llama-server",["43-batching-and-scheduling","56-decode-and-inference"],["HTTP","streaming","slots","metrics"]],
  ["Extending llama.cpp","llama-contributing",["48-llama-cpp-architecture-overview","53-ggml-backend-architecture"],["contributing","instrumentation","benchmark"]]
 ]},
 {volume:3,number:11,title:"Understanding vLLM",chapters:[
  ["vLLM architecture overview","vllm-architecture",["19-what-an-inference-engine-does","44-pagedattention-and-prefix-caching"],["V1","Engine Core","scheduler","workers"]],
  ["Request lifecycle","vllm-request-lifecycle",["59-vllm-architecture-overview"],["API","EngineCore","tokenize","output processing"]],
  ["vLLM scheduler internals","vllm-scheduler",["43-batching-and-scheduling","60-vllm-request-lifecycle"],["token budget","waiting","running","chunked prefill"]],
  ["vLLM KV cache management","vllm-kv-cache",["22-advanced-kv-cache-management","59-vllm-architecture-overview"],["KV blocks","block table","prefix cache"]],
  ["vLLM attention backends and kernels","vllm-attention",["32-flashattention","62-vllm-kv-cache-management"],["attention backend","metadata","kernel selection"]],
  ["Model execution and distributed workers","vllm-workers",["59-vllm-architecture-overview","46-distributed-inference"],["model runner","worker","tensor parallel","CUDA graphs"]],
  ["Advanced vLLM optimization","vllm-optimization",["61-vllm-scheduler","63-vllm-attention-backends-and-kernels"],["prefix caching","speculation","compilation","disaggregation"]],
  ["Extending vLLM","vllm-contributing",["59-vllm-architecture-overview","61-vllm-scheduler"],["instrumentation","benchmark","backend"]]
 ]},
 {volume:3,number:12,title:"MLX and alternative inference engines",chapters:[
  ["MLX architecture","mlx-architecture",["25-apple-silicon","31-computation-graphs"],["array","lazy evaluation","Metal","unified memory"]],
  ["MLX-LM inference","mlx-lm",["67-mlx-architecture","21-kv-cache-fundamentals"],["model loading","prompt cache","generation"]],
  ["SGLang and TensorRT-LLM","alternative-engines",["19-what-an-inference-engine-does","43-batching-and-scheduling"],["SGLang","TensorRT-LLM","runtime"]],
  ["Comparing inference engines","engine-comparison",["48-llama-cpp-architecture-overview","59-vllm-architecture-overview","67-mlx-architecture","69-sglang-and-tensorrt-llm"],["workload","hardware","trade-offs"]]
 ]}
];
const implemented = new Set(["01-language-model","02-tokenization","03-mathematical-foundations","04-neural-network-fundamentals"]);
const unresolvedCatalog: CatalogChapter[] = modules.flatMap(m => m.chapters.map(([title,slug,prerequisites,keywords,status,objectives],i) => {
 const n = chapterCatalogNumber(m.number,i), id = String(n).padStart(2,"0")+"-"+slug;
 return {id,title,volume:m.volume,module:m.number,moduleTitle:m.title,difficulty:m.volume===1&&n<=4?"Foundations":n<=20?"Intermediate":"Advanced",minutes:n<=4?20:25,objectives:objectives??[`Explain ${title.toLowerCase()} and its role in inference.`,`Trace the main calculation or execution path.`,`Analyze the memory, compute, or quality trade-offs.`],prerequisites,keywords,references:refsFor(n),visualization:visualsFor(n),status:status??(implemented.has(id)?"complete":n<=23?"partial":"planned")};
}));
const byNumber = new Map(unresolvedCatalog.map(ch => [Number(ch.id.slice(0,2)),ch.id]));
export const chapterCatalog: CatalogChapter[] = unresolvedCatalog.map(ch => ({...ch,prerequisites:ch.prerequisites.map(id=>byNumber.get(Number(id.slice(0,2)))??id)}));
function chapterCatalogNumber(module:number,index:number){
 const offsets:Record<number,number>={1:1,2:5,3:11,4:19,5:23,6:28,7:33,8:38,9:43,10:48,11:59,12:67};
 return offsets[module]+index;
}
function refsFor(n:number){return n<=4?["cs336"]:n<=10?["attention","rope","rmsnorm","gqa"]:n<=18?["llamaConfig","hfLlama"]:n<=23?["llmSource"]:n<=47?["pagedattention","flashattention","roofline","cuda","metal","mlx"]:n<=58?["llmSource","ggufSpec"]:n<=66?["vllmSource","pagedattention"]: ["mlxSource","vllmSource"]}
function visualsFor(n:number){return n<=4?["token-flight","tensor-microscope"]:n<=14?["architecture-explorer","attention-laboratory","roPE"]:n<=22?["journey","kv-cache","memory-laboratory"]:n<=37?["silicon-explorer","kernel-laboratory","quantization-laboratory"]:n<=47?["performance-simulator","scheduling-laboratory"]:n<=58?["engine-internals","architecture-explorer"]:n<=66?["engine-internals","scheduling-laboratory"]:["silicon-explorer","journey"]}

export const volumes = [
 {id:1,title:"Understanding Transformers",description:"From language probabilities and numerical foundations to complete decoder-only model architectures.",modules:modules.filter(m=>m.volume===1)},
 {id:2,title:"Inference Engineering",description:"From the inference lifecycle through hardware, kernels, quantization, performance, and production serving.",modules:modules.filter(m=>m.volume===2)},
 {id:3,title:"Inside Inference Engines",description:"Follow model execution through pinned implementations in llama.cpp, ggml, vLLM, MLX, and related runtimes.",modules:modules.filter(m=>m.volume===3)},
];
const rawProjects = [
 ["Build a transformer inference engine from scratch",["03-mathematical-foundations","07-self-attention","13-building-a-transformer-block","18-implement-a-transformer-from-scratch"]],
 ["Build a KV cache",["21-kv-cache-fundamentals","22-advanced-kv-cache-management"]],
 ["Implement quantized matrix multiplication",["28-gemm-and-gemv","34-quantization-fundamentals","36-gguf-quantization-formats"]],
 ["Build an inference scheduler",["20-prefill-and-decode","21-kv-cache-fundamentals","43-batching-and-scheduling"]],
 ["Build an out-of-core weight loader",["26-memory-hierarchy","27-operating-system-memory","42-memory-constrained-and-out-of-core-inference"]],
 ["Profile llama.cpp on Apple Silicon",["25-apple-silicon","40-profiling","48-llama-cpp-architecture-overview"]],
 ["Investigate vLLM serving performance",["38-performance-metrics","61-vllm-request-lifecycle","62-vllm-scheduler-internals"]],
 ["Contribute an inference optimization",["40-profiling","41-amdahls-law-and-optimization","58-extending-llama-cpp","66-extending-vllm"]],
] as const;
export const projects = rawProjects.map(([title,dependsOn])=>({title,dependsOn:dependsOn.map(id=>byNumber.get(Number(id.slice(0,2)))??id)}));
export const pathways = [
 {id:"beginner",title:"Beginner path",chapters:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,17,18],optional:[15,16]},
 {id:"architecture",title:"Transformer architecture",chapters:[3,4,5,6,7,8,9,10,11,12,13,14,15,16,17],optional:[18]},
 {id:"inference",title:"Inference engineer",chapters:[19,20,21,22,23,24,26,27,28,31,32,33,34,37,38,39,40,41,43,44,45],optional:[25,29,30,35,36,42,46,47]},
 {id:"llama",title:"llama.cpp developer",chapters:[19,20,21,22,27,28,31,32,34,36,39,40,48,49,50,51,52,53,54,55,56,57,58],optional:[25,29,30]},
 {id:"vllm",title:"vLLM developer",chapters:[19,20,21,22,32,38,39,40,43,44,45,46,47,59,60,61,62,63,64,65,66],optional:[24,30]},
 {id:"apple",title:"Apple Silicon inference",chapters:[19,20,21,23,25,26,27,28,29,34,37,38,39,40,67,68],optional:[42,48,54]},
 {id:"production",title:"Production inference",chapters:[19,20,21,22,38,39,40,41,43,44,45,46,47,59,60,61,62,64,65],optional:[42,63]},
];
