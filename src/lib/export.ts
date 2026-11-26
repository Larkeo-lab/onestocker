import { adobeCategoryNumber } from '@/config/adobe'
import { findPlatform, PLATFORMS, type Platform } from '@/config/platforms'
import { shutterstockCategories } from '@/config/shutterstock'
import type { Asset } from '@/types/asset'

import { downloadCsv, toCsv } from './csv'

/**
 * ตัดข้อความให้พอดีเพดานของแต่ละแพลตฟอร์ม โดยตัดที่ขอบเขตคำ
 *
 * นับเป็นตัวอักษร ไม่ใช่ไบต์ เพราะภาษาไทยและลาวตัวหนึ่งกินหลายไบต์
 */
function fit(value: string, max: number | null): string {
  if (max === null) return value

  const runes = [...value]
  if (runes.length <= max) return value

  const cut = runes.slice(0, max).join('')
  const space = cut.lastIndexOf(' ')
  return (space > max * 0.6 ? cut.slice(0, space) : cut).trim()
}

/** ตัดจำนวนคีย์เวิร์ดให้พอดีเพดาน คำแรก ๆ สำคัญที่สุดจึงตัดจากท้าย */
function keywordsFor(asset: Asset, platform: Platform): string {
  return asset.keywords.slice(0, platform.limits.keywords).join(', ')
}

export type ExportFormat = {
  /** ต้องตรงกับ id ใน config/platforms.ts */
  id: string
  label: string
  headers: string[]
  row: (asset: Asset, platform: Platform) => string[]
  /**
   * true = รูปแบบคอลัมน์ยืนยันกับเทมเพลตทางการแล้ว
   * false = เดาจากรูปแบบทั่วไป ต้องเทียบกับเอกสารของเจ้านั้นก่อนใช้จริง
   */
  verified: boolean
  /**
   * false = ไม่ใส่ BOM หน้าไฟล์ สำหรับเจ้าที่ตรวจชื่อคอลัมน์แบบตรงตัว
   * ไม่ระบุ = ใส่ BOM ให้ Excel อ่านภาษาไทยและลาวได้
   */
  bom?: boolean
}

/**
 * รูปแบบไฟล์ของแต่ละแพลตฟอร์ม
 *
 * เพิ่มเจ้าใหม่ได้โดยเติมรายการที่นี่ที่เดียว ไม่ต้องแก้ที่อื่น
 * แต่ต้องเทียบคอลัมน์กับเทมเพลตทางการของเจ้านั้นก่อน แล้วค่อยตั้ง verified
 */
export const EXPORT_FORMATS: ExportFormat[] = [
  {
    id: 'adobe-stock',
    label: 'Adobe Stock',
    verified: true,
    // Adobe ไม่มีช่อง description และใช้เลขหมวด 1-21 ไม่ใช่ชื่อ
    // Releases เว้นว่างไว้ ใส่เมื่อมีเอกสารยินยอมจากนายแบบหรือเจ้าของสถานที่
    headers: ['Filename', 'Title', 'Keywords', 'Category', 'Releases'],
    row: (asset, platform) => [
      asset.filename,
      fit(asset.title, platform.limits.title),
      keywordsFor(asset, platform),
      adobeCategoryNumber(asset.category),
      '',
    ],
  },
  {
    id: 'shutterstock',
    label: 'Shutterstock',
    verified: true,
    bom: false,
    // คอลัมน์ตามหน้า "How do I include existing metadata with my content submission?"
    // ของ Shutterstock: Filename, Description, Keywords, Categories ต้องมีครบ
    // Description ของ Shutterstock คือ title ส่วนหมวดต้องแปลงจากหมวดของ Adobe
    // คอลัมน์ Illustration / Mature Content / Editorial ไม่บังคับ จึงไม่ใส่
    headers: ['Filename', 'Description', 'Keywords', 'Categories'],
    row: (asset, platform) => [
      asset.filename,
      fit(asset.title, platform.limits.title),
      keywordsFor(asset, platform),
      shutterstockCategories(asset.category, asset.kind),
    ],
  },
  {
    id: 'vecteezy',
    label: 'Vecteezy',
    verified: true,
    bom: false,
    // Vecteezy ต้องการ 4 คอลัมน์แรกชื่อ Filename, Title, Description, Keywords ตามลำดับนี้
    // ชื่อหรือลำดับไม่ตรงจะปฏิเสธทั้งไฟล์ (Vecteezy blog: "Contributors: use a CSV to upload
    // metadata faster") ไม่มีคอลัมน์หมวด และ Description ไม่บังคับ ยังไม่มีข้อมูลนี้จึงเว้นว่าง
    headers: ['Filename', 'Title', 'Description', 'Keywords'],
    row: (asset, platform) => [
      asset.filename,
      fit(asset.title, platform.limits.title),
      '',
      keywordsFor(asset, platform),
    ],
  },
  {
    id: 'general',
    // ชื่อที่แสดงถูกแปลใน ExportMenu (exportMenu.generalFormat)
    label: 'General (all fields)',
    verified: true,
    // ไม่ได้เจาะจงเจ้าไหน ใส่ครบทุกช่องไว้ให้เอาไปปรับเอง
    headers: ['Filename', 'Title', 'Keywords', 'Category'],
    row: (asset, platform) => [
      asset.filename,
      fit(asset.title, platform.limits.title),
      keywordsFor(asset, platform),
      asset.category,
    ],
  },
]

/**
 * แพลตฟอร์มที่ยังไม่มีรูปแบบเฉพาะ ใช้คอลัมน์ชุดเดียวกับ General
 * แต่ตัด title และ keywords ตามเพดานของเจ้านั้น (config/platforms.ts)
 * ยังไม่ได้เทียบกับเทมเพลตทางการ จึงติดป้าย beta
 */
function platformFormat(platform: Platform): ExportFormat {
  return {
    id: platform.id,
    label: platform.name,
    verified: false,
    headers: ['Filename', 'Title', 'Keywords', 'Category'],
    row: (asset, target) => [
      asset.filename,
      fit(asset.title, target.limits.title),
      keywordsFor(asset, target),
      asset.category,
    ],
  }
}

export function findFormat(id: string): ExportFormat {
  const dedicated = EXPORT_FORMATS.find((format) => format.id === id)
  if (dedicated) return dedicated
  const platform = PLATFORMS.find((item) => item.id === id)
  return platform ? platformFormat(platform) : EXPORT_FORMATS[0]
}

/**
 * รูปแบบที่แสดงในเมนู Export ตามแพลตฟอร์มที่เลือกไว้ใน sidebar เรียงตามลำดับที่เลือก
 * General อยู่ท้ายเสมอ ไว้ใช้กับเจ้าที่ไม่ได้เลือก
 */
export function exportFormatsFor(selectedIds: string[]): ExportFormat[] {
  const formats = selectedIds
    .filter((id) => id !== 'general')
    .filter((id) => PLATFORMS.some((platform) => platform.id === id))
    .map(findFormat)
  return [...formats, findFormat('general')]
}

/** 2026-09-11 */
function today(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * exportAssets สร้างไฟล์ CSV แล้วสั่งดาวน์โหลด คืนจำนวนแถวที่เขียนจริง
 *
 * เอาเฉพาะรูปที่สร้าง metadata แล้ว — รูปที่ยังไม่ได้เจนจะได้แถวว่าง
 * ซึ่งทำให้แพลตฟอร์มปฏิเสธทั้งไฟล์
 */
export function exportAssets(assets: Asset[], formatId: string): number {
  const format = findFormat(formatId)
  const platform = findPlatform(formatId)

  const ready = assets.filter(
    (asset) => asset.status === 'generated' && asset.title.trim() !== '',
  )
  if (ready.length === 0) return 0

  const csv = toCsv(
    format.headers,
    ready.map((asset) => format.row(asset, platform)),
  )
  downloadCsv(`${formatId}-${today()}.csv`, csv, { bom: format.bom })

  return ready.length
}
