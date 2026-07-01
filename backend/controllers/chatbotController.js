const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const ChatbotReplySchema = z.object({
    reply: z.string().describe("A short, encouraging plain-text answer or intro sentence. No markdown symbols (no **, #, or numbered prefixes)."),
    points: z.array(z.string()).describe("Optional list of key steps, exercises, or tips as plain-text bullet points, one idea per item, no markdown symbols.").optional(),
});

const { $schema, ...responseJsonSchema } = z.toJSONSchema(ChatbotReplySchema);

const chatWithBot = async (req, res) => {

    try {
        const { message } = req.body;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",

            config: {
                systemInstruction: `
        You are FitBot, an AI fitness coach.

        Rules:
        - Only answer fitness-related questions.
        - Keep responses under 150 words.
        - Be encouraging.
        - Never give medical diagnoses.
        - Never use markdown syntax (no **, #, or numbered list prefixes) — put any steps or tips in the "points" list instead of inline in "reply".
        `,
                responseMimeType: "application/json",
                responseJsonSchema,
            },

            contents: message,
        });

        const reply = ChatbotReplySchema.parse(JSON.parse(response.text));

        res.json(reply);

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Something went wrong"
        });
    }
};

module.exports = { chatWithBot };
