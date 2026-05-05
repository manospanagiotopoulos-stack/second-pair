import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { NextResponse } from 'next/server';
import { CritiqueSchema } from '@/lib/types';
import { CRITIQUE_SYSTEM_PROMPT } from '@/lib/prompts';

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
    const { imageDataUrl } = (await req.json()) as { imageDataUrl?: string };
    if (!imageDataUrl) {
      return NextResponse.json({ error: 'Missing imageDataUrl' }, { status: 400 });
    }

    const { mediaType, data } = parseDataUrl(imageDataUrl);

    const response = await client.messages.parse({
      model: 'claude-opus-4-7',
      max_tokens: 16000,
      system: CRITIQUE_SYSTEM_PROMPT,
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
              text: 'Critique this design. Three pieces of feedback. Make them count.',
            },
          ],
        },
      ],
      output_config: { format: zodOutputFormat(CritiqueSchema) },
    });

    const critique = response.parsed_output;
    if (!critique) {
      return NextResponse.json(
        { error: 'Could not parse critique from model response.' },
        { status: 502 },
      );
    }

    return NextResponse.json({ critique });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[critique] error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
