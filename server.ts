import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.post('/api/gemini/receipt', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in environment secrets.',
        });
      }

      const { textInput, imageBase64, mimeType, accounts } = req.body as {
        textInput?: string;
        imageBase64?: string;
        mimeType?: string;
        accounts?: string[];
      };

      const accountList = Array.isArray(accounts) && accounts.length > 0
        ? accounts.join(', ')
        : "Touch 'n Go eWallet, Maybank Savings, CIMB Current, ShopeePay, Cash Wallet";

      const promptText = `Extract Malaysian personal finance transaction details from this ${
        imageBase64 ? 'receipt image' : 'natural-language entry'
      }.
Available user accounts: ${accountList}.
Today's reference date: 2026-12-13.
Rules:
- Convert RM amounts to integer sen (e.g. RM 12.50 => 1250).
- Estimate 6% or 8% Malaysian SST in integer sen if shown on receipt or typical for dining/telco; otherwise 0.
- Classify lhdnCategory into one of: "none", "lifestyle" (books, internet, electronics, sports), "epf_insurance" (EPF, KWSP, takaful, life insurance), "medical" (clinic, pharmacy, hospital), or "zakat" (zakat, fitrah, masjid sedekah).
- Pick a clean Malaysian category such as: "Mamak & Kopitiam", "Food & Groceries", "Grab / Transit", "Toll & Parking", "Utilities (TNB & Unifi)", "Shopping", "Healthcare", "Zakat & Sedekah", "Lifestyle & Books", "EPF & Takaful".
- Provide confidence as an integer 0..100.
${textInput ? `User note / text: "${textInput}"` : ''}`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (imageBase64 && mimeType) {
        parts.push({
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              payee: { type: Type.STRING },
              amountSen: { type: Type.INTEGER },
              date: { type: Type.STRING, description: 'YYYY-MM-DD' },
              category: { type: Type.STRING },
              accountName: { type: Type.STRING },
              sstSen: { type: Type.INTEGER },
              lhdnCategory: {
                type: Type.STRING,
                enum: ['none', 'lifestyle', 'epf_insurance', 'medical', 'zakat'],
              },
              confidence: { type: Type.INTEGER },
              notes: { type: Type.STRING },
            },
            required: [
              'payee',
              'amountSen',
              'date',
              'category',
              'accountName',
              'sstSen',
              'lhdnCategory',
              'confidence',
              'notes',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      console.error('Gemini receipt extraction error:', error);
      return res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to extract receipt details.',
      });
    }
  });

  app.post('/api/gemini/insights', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in environment secrets.',
        });
      }

      const { question, summary, language } = req.body as {
        question?: string;
        summary?: Record<string, unknown>;
        language?: 'en' | 'ms';
      };

      const langInstruction =
        language === 'ms'
          ? 'Respond naturally in Bahasa Malaysia (with RM currency).'
          : 'Respond concisely in Malaysian English (with RM currency).';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Financial context (anonymized totals in MYR): ${JSON.stringify(summary ?? {})}\n\nUser question: ${
          question || 'Give me a calm summary of my December spending and LHDN tax relief opportunities.'
        }`,
        config: {
          systemInstruction: `You are Duitku AI, a calm personal money assistant for Malaysians. ${langInstruction} Be specific with the user's actual RM numbers from the context. Remind the user briefly at the end that insights are informational and not regulated financial advice. Keep response under 130 words.`,
        },
      });

      return res.json({ answer: response.text ?? '' });
    } catch (error) {
      console.error('Gemini insights error:', error);
      return res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to generate AI insight.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Duitku server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
