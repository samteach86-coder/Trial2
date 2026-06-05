import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini client to prevent startup crashes when API key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Ensure the API routes are declared BEFORE the Vite/static middleware
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Endpoint 1: Analyze Story Starter & Generate Socratic Guidance + Choices
app.post("/api/twist/analyze", async (req, res) => {
  try {
    const { originalStory } = req.body;
    if (!originalStory || typeof originalStory !== "string" || originalStory.trim().length === 0) {
      return res.status(400).json({ error: "Story starter content is required." });
    }

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are Twist-O-Bot, an expert writing coach for primary school children (ages 7-12). Unravel a kid's story starter and prepare creative guidance.

Student's Story Starter:
"${originalStory}"

Follow these rules for your response:
1. Do NOT write the story or the twist for them.
2. In 'encouragingFeedback', praise the hook, elements of their story, or choice of words. Keep it simple, clear, and high-energy.
3. In 'socraticQuestion', write a single, exciting question that guides them how to look at characters, settings, or assumptions differently. Highlight how a twist breaks expectations! E.g. "What if the spooky house wasn't built for ghosts, but for something silly?" or "What if the treasure chest was actually alive and had feelings?"
4. In 'scaffoldChoices', provide exactly 3 ideas representing different kinds of twists the student could use if they are stuck. One should be a "Role Reversal", one a "Secret Surprise Context", and one an "Opposite Motive". Do NOT make the twist details too detailed; give them a starting jump-off point so they still have to develop it into a complete scene.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            encouragingFeedback: {
              type: Type.STRING,
              description: "Energetic and child-friendly praise of their original story premise. Do not mention twists here, just praise their creativity."
            },
            socraticQuestion: {
              type: Type.STRING,
              description: "A single magical, socratic question that opens their mind to a twist. Use kid-friendly, playful words."
            },
            scaffoldChoices: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "Simple identifier like 'choice_1', 'choice_2', 'choice_3'" },
                  title: { type: Type.STRING, description: "A simple, fun, dramatic name for this path (e.g. 'The Friendly Fiend', 'Wrong Destination')" },
                  description: { type: Type.STRING, description: "The core surprise setup (e.g. 'The monster is actually just a big softie looking for their lost teddy bear.')" },
                  whyItsTwisty: { type: Type.STRING, description: "A kid-friendly explanation of why this surprise completely flips the reader's assumptions." }
                },
                required: ["id", "title", "description", "whyItsTwisty"]
              },
              description: "Exactly 3 structured guidance choices for primary students to make if they struggle."
            }
          },
          required: ["encouragingFeedback", "socraticQuestion", "scaffoldChoices"]
        }
      }
    });

    const parsedData = JSON.parse(response.text?.trim() || "{}");
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Error analyzing story:", error);
    return res.status(500).json({ error: error.message || "Something went wrong while connecting to the tutor bot." });
  }
});

// Endpoint 2: Evaluation of Student's Twist Idea
app.post("/api/twist/evaluate-student", async (req, res) => {
  try {
    const { originalStory, socraticQuestion, studentTwist, wasChoiceSelected, selectedChoiceTitle } = req.body;

    if (!studentTwist || typeof studentTwist !== "string" || studentTwist.trim().length === 0) {
      return res.status(400).json({ error: "Please enter your twist idea first!" });
    }

    const ai = getGeminiClient();

    let contextPrompt = "";
    if (wasChoiceSelected) {
      contextPrompt = `The student chose the starting option titled: "${selectedChoiceTitle}".
To prevent cognitive offloading, they had to write their own words, add creative details, or adapt this choice into their story.
Their response: "${studentTwist}"`;
    } else {
      contextPrompt = `The student answered the Socratic question: "${socraticQuestion}".
Their response representing their custom twist: "${studentTwist}"`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are Twist-O-Bot, the primary school writing coach.
Evaluate the kid's twist response below and guide them to reflect on whether it is "twisty enough" (surprising and logical).

Original Story Context:
"${originalStory}"

${contextPrompt}

Follow these rules:
1. In 'isActuallyTwisty', set to true if the student adds or selects a real surprise elements that breaks normal expectations. If the response is extremely lazy or doesn't have a surprise (e.g. "it was fine" or "they fought and saved the castle"), set to false.
2. In 'coachFeedback', address the student directly. Sincerity and extreme positive encouragement are key. Talk about their twist choice. If it is twisty, celebrate why! If they chose standard assumptions (no twist), tell them warmly: "That is a cool action story ending! But what could happen that is SUPER unexpected?" and suggest a tiny hint.
3. In 'reflectionPrompt', ask a reflective question. For children, reflection is key. Ask them how they feel this twist affects the characters or readers, or ask them a neat question like: "How do you think your reader's face will look when they read this?"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isActuallyTwisty: {
              type: Type.BOOLEAN,
              description: "Is the student's concept actually surprising or breaking assumptions?"
            },
            coachFeedback: {
              type: Type.STRING,
              description: "Warm, supportive, child-friendly feedback explaining the value/outcome of their surprise idea."
            },
            reflectionPrompt: {
              type: Type.STRING,
              description: "A fun reflection prompt for the student, challenging them to rate, evaluate, or picture reader reactions."
            }
          },
          required: ["isActuallyTwisty", "coachFeedback", "reflectionPrompt"]
        }
      }
    });

    const parsedData = JSON.parse(response.text?.trim() || "{}");
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Error evaluating twist:", error);
    return res.status(500).json({ error: error.message || "Failed to get review from Twist-O-Bot." });
  }
});

// Configure Vite or Static Assets serving
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite dev middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA fallback handling
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

setupServer();
