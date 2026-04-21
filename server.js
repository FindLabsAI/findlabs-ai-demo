const express = require("express");
const path = require("path");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const nodemailer = require("nodemailer");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `
You are an AI assistant.

Return JSON ONLY.

If email:
{
  "action": "send_email",
  "to": "name",
  "subject": "subject",
  "body": "body"
}

Else:
{
  "action": "chat",
  "reply": "response"
}
          `
        },
        { role: "user", content: message }
      ]
    });

    const parsed = JSON.parse(
      completion.choices[0].message.content
    );

    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "AI error" });
  }
});

app.post("/api/send-email", async (req, res) => {
  try {
    const { to, subject, body } = req.body;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to,
      subject,
      text: body
    });

    res.json({ success: true, from: process.env.EMAIL_USER });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Email failed" });
  }
});

app.listen(port, () => {
  console.log(`Running at http://localhost:${port}`);
});