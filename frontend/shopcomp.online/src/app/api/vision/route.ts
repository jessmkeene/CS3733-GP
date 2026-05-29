import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { image } = body || {}
    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    // image is expected as a data URL: data:<type>;base64,<data>
    const match = /^data:(.+);base64,(.+)$/.exec(image)
    if (!match) {
      return NextResponse.json({ error: 'Invalid data URL' }, { status: 400 })
    }

    const mime = match[1]
    const b64 = match[2]
    const dataUrl = image // keep the data URL string

    // Use the service key provided
    const client = new OpenAI({ 
      apiKey: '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'
    })

    // Use Chat Completions API with vision support
    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this receipt image and extract the following information in JSON format: {"storeName": "store name", "date": "date", "items": [{"name": "item name", "price": price, "quantity": quantity, "category": "category"}]}. Return only valid JSON.',
            },
            {
              type: 'image_url',
              image_url: {
                url: dataUrl
              }
            }
          ]
        }
      ],
      max_tokens: 2000,
    })

    // Extract text from response
    let summary = ''
    if (response.choices && response.choices.length > 0) {
      const message = response.choices[0].message
      if (message && message.content) {
        summary = message.content
      }
    }

    return NextResponse.json({ summary })
  } catch (err: any) {
    console.error('Vision API error', err)
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 })
  }
}

