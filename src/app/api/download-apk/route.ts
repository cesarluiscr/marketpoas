import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export const dynamic = 'force-static'

export async function GET() {
  try {
    const apkPath = path.join(process.cwd(), 'public', 'MarketPoas.bin')
    const buffer = fs.readFileSync(apkPath)
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': 'attachment; filename="MarketPoas.apk"',
        'Cache-Control': 'public, max-age=86400',
        'Content-Length': String(buffer.length),
      },
    })
  } catch (e) {
    return NextResponse.json({ error: 'APK no disponible' }, { status: 404 })
  }
}
