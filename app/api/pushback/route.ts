import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { NextResponse } from 'next/server';
import { PushbackSchema } from '@/lib/types';
import { PUSHBACK_SYSTEM_PROMPT, buildPushbackUserMessage } from '@/lib/prompts';

export const runtime = 'nodejs';
export const maxDuration = 60;

const client = new Anthropic();

type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp';

function parseDataUrl(dataUrl: string): { mediaType: ImageMediaType; data: string } {
  const match = /^data:(image\/(?:png|jpeg|jpg|gif|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Unsupported image. Use PNG, JPEG, GIF, or WebP.');
  }
  const raw = match[1];
  const mediaType = (raw === 'image/jpg' ? 'image/jpeg' : raw) as ImageMediaType;
  return { mediaType, data: match[2] };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      imageDataUrl?: string;
      feedbackTitle?: string;
      feedbackBody?: string;
      pushback?: string;
    };
    const { imageDataUrl, feedbackTitle, feedbackBody, pushback } = body;

    if (!imageDataUrl || !feedbackTitle || !feedbackBody || !pushback) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { mediaType, data } = parseDataUrl(imageDataUrl);

    const response = await client.messages.parse({
      model: 'claude-opus-4-7',
      max_tokens: 4000,
      system: PUSHBACK_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data },
            },
            {
              type: 'text',
              text: buildPushbackUserMessage(feedbackTitle, feedbackBody, pushback),
            },
          ],
        },
      ],
      output_config: { format: zodOutputFormat(PushbackSchema) },
    });

    const reply = response.parsed_output;
    if (!reply) {
      return NextResponse.json(
        { error: 'Could not parse pushback response from model.' },
        { status: 502 },
      );
    }

    return NextResponse.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[pushback] error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
