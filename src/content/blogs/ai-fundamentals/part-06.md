# What's Actually Inside an LLM? Understanding Transformers

In the previous blogs, we understood LLMs, Tokens, Embeddings, Vector Databases, and RAG.

We know that an LLM takes our input, processes it, and generates a response. But have you ever wondered what actually happens inside an LLM?

How does it understand the relationship between different words in a sentence? How does it know which words are important when generating a response?

To understand this, we first need to learn about the Transformer Architecture.

## What Is a Transformer?

A Transformer is a deep learning architecture mainly designed to process sequential data, especially text.

It was introduced in a research paper called Attention Is All You Need in 2017.

Before Transformers became popular, many language models used architectures that processed text one step at a time. Transformers introduced a different approach using something called Attention.

Attention allows the model to identify relationships between different words in a sentence and understand which parts of the input are important.

Let's understand this with an example.

## How Does a Transformer Understand Context?

Consider this sentence:

"The boy went to the shop because he wanted to buy a book."

Now, look at the word "he".

How do we know who "he" refers to?

We understand that it refers to the boy.

But how does an AI model identify this relationship?

This is where the attention mechanism helps.

The model looks at the different words in the sentence and learns how they are related to one another.

It can identify that "he" is closely connected to "boy" in this context.

This helps the model understand the sentence beyond just processing individual words.

## What Happens Inside a Transformer?

A Transformer contains multiple components that work together.

Let's understand some of the important ones.

### 1. Embeddings

First, the input text is converted into tokens. These tokens are then represented using numerical vectors called embeddings.

These vectors provide the model with numerical representations of the input.

### 2. Positional Information

Transformers process tokens in parallel, so they need a way to represent the order of tokens in a sentence.

For example:

- "Dog bites man."
- "Man bites dog."

Both sentences contain the same words, but their meanings are different because the word order changes.

Positional information helps the model understand the position of each token in the sequence.

### 3. Self-Attention

This is one of the most important components of a Transformer.

Self-attention allows each token to consider other tokens in the input and identify which ones are important for understanding its context.

For example, when processing the word "he", the model can pay more attention to the word "boy".

We will understand this mechanism in more detail in the upcoming blogs.

### 4. Feed-Forward Network

After the attention operation, the information passes through another component called the Feed-Forward Network.

It applies additional transformations to the information so that the model can learn more complex patterns.

Transformers also use other components, such as residual connections and normalization layers, to help the network train and work effectively.

## Is an LLM the Same as a Transformer?

Not exactly.

A Transformer is an architecture, whereas an LLM is a trained language model.

Many modern LLMs are built using Transformer-based architectures.

Think of the Transformer as the design or structure, and the LLM as the trained model built using that structure.

## What Have We Learned?

So far, we have understood:

- Transformer: A deep learning architecture used by many modern LLMs.
- Attention: Helps the model identify relationships between different tokens.
- Positional Information: Helps the model understand the order of tokens.
- Feed-Forward Network: Performs additional transformations on the information.

But we have only discussed attention at a high level.

How does the model actually calculate which tokens are important? How does it decide what information to focus on?

That's where Query, Key, and Value (Q, K, V) come into the picture. Let's understand them in the next blog.
