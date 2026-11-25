import { Check, ChevronDown, Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { exportAssets, exportFormatsFor } from '@/lib/export'
import { cn } from '@/lib/utils'
import { usePlatformsStore } from '@/store/platforms'
import type { Asset } from '@/types/asset'

/** นานแค่ไหนที่ยังโชว์ว่าเพิ่งดาวน์โหลดไปกี่แถว */
const CONFIRM_MS = 2500

export function ExportMenu({ assets }: { assets: Asset[] }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  // แพลตฟอร์มที่เพิ่มไว้ใน sidebar มีให้เลือกในเมนูนี้ด้วย
  const selectedIds = usePlatformsStore((state) => state.selectedIds)
  const formats = exportFormatsFor(selectedIds)
  const [exported, setExported] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  // ส่งออกได้เฉพาะรูปที่มีผลลัพธ์แล้ว รูปที่ยังไม่ได้เจนจะกลายเป็นแถวว่าง
  // ซึ่งทำให้แพลตฟอร์มปฏิเสธทั้งไฟล์
  const ready = assets.filter(
    (asset) => asset.status === 'generated' && asset.title.trim() !== '',
  ).length

  function run(formatId: string) {
    setOpen(false)
    const count = exportAssets(assets, formatId)

    setExported(count)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setExported(null), CONFIRM_MS)
  }

  return (
    <div className="relative">
      <Button
        size="sm"
        disabled={ready === 0}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={
          ready === 0
            ? t('exportMenu.nothingReady')
            : t('exportMenu.exportCount', { count: ready })
        }
      >
        {exported === null ? (
          <Download className="size-3.5" aria-hidden />
        ) : (
          <Check className="size-3.5 text-success" aria-hidden />
        )}
        {exported === null
          ? t('exportMenu.button')
          : t('exportMenu.exported', { count: exported })}
        <ChevronDown className="size-3 opacity-60" aria-hidden />
      </Button>

      {open ? (
        <>
          {/* คลิกที่อื่นแล้วปิดเมนู */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

          <div
            role="menu"
            className="absolute right-0 z-50 mt-1 max-h-[70vh] w-56 overflow-y-auto rounded-lg border border-border bg-card py-1 shadow-lg"
          >
            <p className="px-3 py-1.5 text-[10px] font-semibold tracking-[0.08em] text-subtle-foreground uppercase">
              {t('exportMenu.chooseFormat')}
            </p>

            {formats.map((format) => (
              <button
                key={format.id}
                type="button"
                role="menuitem"
                onClick={() => run(format.id)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors hover:bg-muted"
              >
                <span>
                  {format.id === 'general'
                    ? t('exportMenu.generalFormat')
                    : format.label}
                </span>
                {format.verified ? null : (
                  <span
                    title={t('exportMenu.betaTitle')}
                    className="shrink-0 rounded border border-warning/40 bg-warning-soft px-1.5 py-0.5 font-mono text-[9px] tracking-wide text-warning uppercase"
                  >
                    {t('exportMenu.beta')}
                  </span>
                )}
              </button>
            ))}

            <p
              className={cn(
                'mt-1 border-t border-border px-3 pt-2 pb-1',
                'text-[11px] leading-relaxed text-subtle-foreground',
              )}
            >
              {t('exportMenu.hint')}
            </p>
          </div>
        </>
      ) : null}
    </div>
  )
}
