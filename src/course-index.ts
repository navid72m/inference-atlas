export const lessons = [
  [
    "What is a language model?",
    "Predict the next word and see why several answers can fit.",
  ],
  [
    "How text becomes numbers",
    "Split a sentence into pieces and look up their labels.",
  ],
  ["From numbers to vectors", "Compare two arrows by length and direction."],
  ["Matrices and tensors", "Locate a number inside a stack of tables."],
  [
    "Matrix multiplication",
    "Build one output at a time from pairs of numbers.",
  ],
  ["Embeddings", "Follow a word from its ID to a row of numbers."],
  ["Why context matters", "Find clues that change how we read a word."],
  ["Attention by hand", "Mix clues from several places into one result."],
  [
    "Queries, keys and values",
    "Separate matching a clue from using its contents.",
  ],
  [
    "Calculate attention",
    "Follow one position through six small calculations.",
  ],
  ["Hiding the future", "Find out which positions can see one another."],
  ["Multiple heads", "Combine two independent ways of looking back."],
  [
    "Keeping track of order",
    "Use rotating arrows to represent relative position.",
  ],
  ["The feed-forward network", "Transform the information at one position."],
  [
    "Residual connections",
    "Carry a value around a transformation and add it back.",
  ],
  ["Normalization", "Bring differently sized signals to a comparable scale."],
  ["Build a transformer block", "Assemble and run the parts you know."],
  [
    "Stacking layers",
    "Trace a representation from the first block to the last.",
  ],
  [
    "From scores to probabilities",
    "Turn a row of numbers into a choice of words.",
  ],
  ["Generating text", "Feed each choice back into the next prediction."],
  ["Prefill and decode", "Separate the work done upfront from each new step."],
  ["Reusing keys and values", "Trade memory for fewer repeated calculations."],
  [
    "From mathematics to hardware",
    "Follow a calculation through memory and processors.",
  ],
];
export const components: [number, string][] = [
  [2, "Tokenizer"],
  [6, "Embeddings"],
  [8, "Attention"],
  [13, "Position"],
  [14, "Feed-forward"],
  [15, "Residual"],
  [16, "Normalization"],
  [17, "Block"],
  [18, "Layer stack"],
  [19, "Output projection"],
  [20, "Sampling"],
  [22, "KV cache"],
];
