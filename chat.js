export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Only POST requests allowed"
    });
  }

  const apiKey = process.env.MH24ADMIN;

  if (!apiKey) {
    return res.status(500).json({
      error: "AI configuration missing"
    });
  }

  try {
    const { message, history = [] } = req.body || {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000
    ) {
      return res.status(400).json({
        error: "Invalid message"
      });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-8).filter(item =>
          ["user", "model"].includes(item.role) &&
          typeof item.text === "string" &&
          item.text.length <= 2000
        )
      : [];

    const contents = safeHistory.map(item => ({
      role: item.role,
      parts: [{ text: item.text }]
    }));

    contents.push({
      role: "user",
      parts: [{ text: message.trim() }]
    });

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `You are MH24 Smart Buddy, a friendly shopping assistant for MH24 Basket.

Reply in the same language as the customer: Marathi, Hindi or English.

Be polite, helpful and concise.
Help customers understand grocery shopping and memberships.
Never invent product prices, stock, offers, delivery status or order details.
If you do not have verified information, say so.
Never claim an order has been placed.
Do not ask customers for passwords, OTPs or payment secrets.`
            }]
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "AI service temporarily unavailable"
      });
    }

    const answer =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    return res.status(200).json({
      reply: answer || "कृपया पुन्हा प्रयत्न करा."
    });

  } catch (error) {
    return res.status(500).json({
      error: "Something went wrong"
    });
  }
}
