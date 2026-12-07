import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export const dynamic = 'force-static'

export async function GET() {
  try {
    const apkPath = path.join(process.cwd(), 'src/app/api/download-apk/MarketPoas.apk')
    let buffer: Buffer
    try {
      buffer = fs.readFileSync(apkPath)
    } catch {
      buffer = fs.readFileSync(path.join(process.cwd(), 'public', 'MarketPoas.apk'))
    }
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': 'attachment; filename="MarketPoas.apk"',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch {
    return NextResponse.json({ error: 'APK no disponible en este momento' }, { status: 404 })
  }
}
