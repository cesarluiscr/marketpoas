import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export const dynamic = 'force-static'

export async function GET() {
  try {
    const apkPath = path.join(__dirname, 'MarketPoas.apk')
    let buffer: Buffer
    try {
      buffer = fs.readFileSync(apkPath)
    } catch {
      // Intentar ruta alternativa
      buffer = fs.readFileSync(path.join(process.cwd(), 'src/app/api/download-apk/MarketPoas.apk'))
    }
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': 'attachment; filename="MarketPoas.apk"',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch {
    return NextResponse.json({ error: 'APK no disponible en este momento. Descarga directa desde el repositorio.' }, { status: 404 })
  }
}
