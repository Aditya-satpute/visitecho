<div align="center">

<img src="assets/echo-hello.webp" alt="Echo, a small furry blue cube, waving hello" width="200">

# Echo

**What if your notes knew more together?**

Echo is a notes app that finds the ideas that belong together across your notes, and answers your questions with quotes from what you wrote.

### [See it live](https://aditya-satpute.github.io/visitecho/) &nbsp;·&nbsp; [View repository](https://github.com/Aditya-satpute/Echo)

</div>

[![The Echo landing page: What if your notes knew more together?](docs/images/hero.jpg)](https://aditya-satpute.github.io/visitecho/)

This repository holds Echo's landing page. The app is built in a separate repository, and its architecture is explained below.

## The idea

Most notes apps store thoughts and never bring them back. You write down something about AI in March and something about psychology in June, and never notice that they describe the same thing.

| You wrote about | And, separately, about | What they share |
| --- | --- | --- |
| **Hallucination** in language models | **False memories** in people | Both fill a gap with what sounds right |
| **Context window** | **Working memory** | Both think better with less in view |
| **Reinforcement learning** | **Dopamine** | Both learn from surprise |
| **Agentic AI** | **The scientific method** | Both guess, test and look again |

Echo looks for links like these. A connection only counts when Echo can give a reason and an exact quote from both notes.

![Notes on AI and on the mind, drawn as a connected network](docs/images/network.jpg)

## Architecture

You write in the browser, so typing is instant and works offline. The server keeps a copy and does what a browser can't: search by meaning, and answer questions.

```mermaid
flowchart LR
  subgraph Browser
    E[Editor] --> I[(IndexedDB)]
    D[Discussion]
    S[Search]
  end
  subgraph Server["Next.js server"]
    A[Notes API]
    R[Answer pipeline]
    H[Hybrid search]
  end
  M[(MongoDB Atlas<br/>notes and vectors)]
  G[Gemini<br/>embeddings and answers]

  I -->|sync| A --> M
  A -->|after saving| G
  G -->|768-number vector| M
  S --> H
  D --> R --> H --> M
  R --> G
```

| Part | Built with |
| --- | --- |
| Interface | Next.js, React, BlockNote editor, Zustand |
| Local storage | IndexedDB |
| Database | MongoDB Atlas |
| Search | Atlas Search for words, Atlas Vector Search for meaning |
| AI | Google Gemini, for embeddings and for answers |

## How one question becomes an answer

Say you ask: **"Why do language models make things up?"**

```mermaid
flowchart LR
  Q([Question]) --> P[Plan] --> T[Retrieve] --> C[Select] --> W[Write] --> K{Check quotes}
  K -->|pass| N([Answer with sources])
  K -->|a part fails: one more try| W
```

### 1. Hybrid search finds the notes

Echo runs two searches at once. **Keyword search** finds notes that use your words. **Semantic search** finds notes that mean the same thing, even if they share no words with your question.

| Position | By words | By meaning |
| --- | --- | --- |
| 1 | Hallucination | False memories |
| 2 | Open-weight models | Hallucination |
| 3 | | Overconfidence |

The two lists are merged with Reciprocal Rank Fusion. Each list gives a note `1 / (60 + position)`, so a note found by both rises to the top:

| Merged | Score |
| --- | --- |
| **Hallucination** | 1/61 + 1/62 = **0.0325** |
| False memories | 1/61 = 0.0164 |
| Open-weight models | 1/62 = 0.0161 |
| Overconfidence | 1/63 = 0.0159 |

A keyword search alone would have missed *False memories*, the most surprising note of the four.

![The hybrid search demo on the landing page](docs/images/search.jpg)

### 2. Context management picks what the model reads

A model does better with a tight selection than with everything at once. Echo works within a budget of 12,000 tokens by default and guarantees each source a share, so a long chat can't crowd out your notes.

```mermaid
pie showData
  "Your notes" : 40
  "This conversation" : 20
  "Folders, tags and titles" : 12
  "Background" : 10
  "Past discussions" : 10
  "Related notes" : 8
```

The best fit goes in first, then importance and freshness decide. Room that one part doesn't use passes to the others.

### 3. RAG writes the answer, and code checks it

RAG stands for retrieval-augmented generation: find the right notes first, then let the model answer from them.

> They have to say something, so they pick what sounds likely **[1]**. You noted that people do the same when they remember **[2]**.
>
> **[1] Hallucination:** "A model with no answer still has a most likely next word."
> **[2] False memories:** "Recall rebuilds the scene, and fills the gaps with what usually happens."

Before you see an answer, Echo's own code compares every quote with the note it came from. If a part fails, Echo tries once more. If your notes don't hold an answer, it says so.

*The notes in this example were written for illustration.*

## Good to know

- Notes, searches and discussions are sent to Google's Gemini to be processed.
- Quotes are checked word for word, but Echo can still misread one. The original line is always shown so you can judge.
- Echo compares the latest 150 notes when it looks for connections. Search covers all of them.

## Run the landing page

It is plain HTML, CSS and JavaScript, with nothing to install or build. Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

| Path | What it holds |
| --- | --- |
| `index.html` | The page and its text |
| `styles.css` | Layout, colours and screen sizes |
| `script.js` | The note network and the search demo |
| `assets/` | Artwork, Echo's animations and the font |
| `docs/images/` | Screenshots used in this file |

GitHub Pages publishes the `main` branch, so a push to `main` updates the live site.
