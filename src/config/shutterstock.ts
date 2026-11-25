import type { ADOBE_CATEGORIES } from '@/config/adobe'
import type { MediaKind } from '@/types/asset'

/**
 * หมวดหมู่ของ Shutterstock สะกดตามหน้า Content publishing standards ของ Shutterstock
 * (ส่วน Category Definitions) ตัวที่ติด imageOnly ใช้กับวิดีโอไม่ได้ ("* Not available for video")
 *
 * ใส่ชื่อที่ไม่อยู่ในรายการนี้ Shutterstock ปฏิเสธทั้งแถว
 * ("You have entered an invalid category") จึงต้องแปลงจากหมวดของ Adobe ก่อนเสมอ
 */
export const SHUTTERSTOCK_CATEGORIES = {
  Abstract: { imageOnly: true },
  'Animals/Wildlife': { imageOnly: false },
  Arts: { imageOnly: false },
  'Backgrounds/Textures': { imageOnly: false },
  'Beauty/Fashion': { imageOnly: true },
  'Buildings/Landmarks': { imageOnly: false },
  'Business/Finance': { imageOnly: false },
  Celebrities: { imageOnly: true },
  Education: { imageOnly: false },
  'Food and Drink': { imageOnly: false },
  'Healthcare/Medical': { imageOnly: false },
  Holidays: { imageOnly: false },
  Industrial: { imageOnly: false },
  Interiors: { imageOnly: true },
  Miscellaneous: { imageOnly: true },
  Nature: { imageOnly: false },
  Objects: { imageOnly: false },
  'Parks/Outdoor': { imageOnly: true },
  People: { imageOnly: false },
  Religion: { imageOnly: false },
  Science: { imageOnly: false },
  'Signs/Symbols': { imageOnly: false },
  'Sports/Recreation': { imageOnly: false },
  Technology: { imageOnly: false },
  Transportation: { imageOnly: false },
  Vintage: { imageOnly: true },
} as const

export type ShutterstockCategory = keyof typeof SHUTTERSTOCK_CATEGORIES

/**
 * หมวดของ Adobe (ที่โมเดลตอบ) → หมวดของ Shutterstock ใส่ได้ 1–2 หมวด
 * เลือกเฉพาะหมวดที่ใช้ได้ทั้งรูปและวิดีโอ ไฟล์ CSV เดียวจึงใช้ได้กับทั้งสองแบบ
 */
const FROM_ADOBE: Record<(typeof ADOBE_CATEGORIES)[number], ShutterstockCategory[]> = {
  Animals: ['Animals/Wildlife', 'Nature'],
  'Buildings and Architecture': ['Buildings/Landmarks'],
  Business: ['Business/Finance'],
  Drinks: ['Food and Drink'],
  'The Environment': ['Nature'],
  'States of Mind': ['People'],
  Food: ['Food and Drink'],
  'Graphic Resources': ['Backgrounds/Textures'],
  'Hobbies and Leisure': ['Sports/Recreation'],
  Industry: ['Industrial'],
  Landscape: ['Nature'],
  Lifestyle: ['People'],
  People: ['People'],
  'Plants and Flowers': ['Nature'],
  'Culture and Religion': ['Religion'],
  Science: ['Science'],
  'Social Issues': ['People'],
  Sports: ['Sports/Recreation'],
  Technology: ['Technology'],
  Transport: ['Transportation'],
  Travel: ['Buildings/Landmarks', 'Nature'],
}

/**
 * ค่าคอลัมน์ Categories ของ Shutterstock คั่นด้วยจุลภาคตามที่ Shutterstock กำหนด
 * ไม่รู้จักหมวด: รูปใช้ Miscellaneous ส่วนวิดีโอเว้นว่าง (Miscellaneous ใช้กับวิดีโอไม่ได้)
 * ให้ผู้ใช้เลือกเองบนเว็บ ดีกว่าเดาหมวดผิด
 */
export function shutterstockCategories(adobeCategory: string, kind: MediaKind): string {
  const mapped = FROM_ADOBE[adobeCategory as keyof typeof FROM_ADOBE] ?? []
  const usable = mapped.filter(
    (category) => kind !== 'video' || !SHUTTERSTOCK_CATEGORIES[category].imageOnly,
  )
  if (usable.length > 0) return usable.slice(0, 2).join(',')
  return kind === 'video' ? '' : 'Miscellaneous'
}
