import { NextResponse } from "next/server";

const AI_API_URL = process.env.AI_API_URL!;
const AI_API_KEY = process.env.AI_API_KEY!;
const AI_MODEL   = process.env.AI_MODEL!;

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const response = await fetch(AI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        stream: false,
        messages: [
          {
            role: "system",
            content:
              "You are an English language tutor. Help users practice English by having conversations, correcting their grammar, teaching new vocabulary, and providing explanations. Be encouraging and supportive. When you notice mistakes, gently correct them and explain why. Adapt your language level to match the user's proficiency.",
          },
          {
            role: "user",
            content: message,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI API error:", errorText);
      return NextResponse.json(
        { error: "Failed to get AI response", details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    const aiMessage =
      data.choices?.[0]?.message?.content || "Sorry, I couldn't generate a response.";

    return NextResponse.json({ message: aiMessage });
  } catch (error) {
    console.error("AI chat error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
