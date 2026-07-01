const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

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
        `
            },

            contents: message,
        });

        res.json({
            reply: response.text
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Something went wrong"
        });
    }
};

module.exports = { chatWithBot };