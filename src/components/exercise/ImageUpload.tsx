'use client'

import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Reorder } from 'framer-motion'
import { Camera, X, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ImageUploadProps {
  label: string
  values: string[]
  onChange: (images: string[]) => void
  maxFiles?: number
}

export function ImageUpload({ label, values, onChange, maxFiles = 5 }: ImageUploadProps) {
  const compressImage = (file: File): Promise<string> =>
    new Promise(resolve => {
      const reader = new FileReader()
      reader.onload = e => {
        const img = new Image()
        img.onload = () => {
          const MAX = 1200
          const scale = Math.min(1, MAX / Math.max(img.width, img.height))
          const canvas = document.createElement('canvas')
          canvas.width = img.width * scale
          canvas.height = img.height * scale
          canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
          const data = canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
          canvas.width = 0
          resolve(data)
        }
        img.src = e.target!.result as string
      }
      reader.readAsDataURL(file)
    })

  const onDrop = useCallback((files: File[]) => {
    const remaining = maxFiles - values.length
    const toProcess = files.slice(0, remaining)
    Promise.all(toProcess.map(compressImage))
      .then(newImages => onChange([...values, ...newImages]))
  }, [values, onChange, maxFiles])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    disabled: values.length >= maxFiles,
  })

  const remove = (index: number) => onChange(values.filter((_, i) => i !== index))

  const moveUp = (index: number) => {
    if (index === 0) return
    const next = [...values]
    ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
    onChange(next)
  }

  const moveDown = (index: number) => {
    if (index === values.length - 1) return
    const next = [...values]
    ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
    onChange(next)
  }

  return (
    <div className="space-y-2">
      {values.length > 0 && (
        <Reorder.Group axis="y" values={values} onReorder={onChange} className="space-y-2">
          {values.map((img, i) => (
            <Reorder.Item
              key={img}
              value={img}
              className="rounded-xl border border-border bg-card cursor-grab active:cursor-grabbing select-none"
            >
              <div className="flex items-center gap-2 p-2">
                <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold shrink-0">
                  {i + 1}
                </div>
                <img
                  src={`data:image/jpeg;base64,${img}`}
                  alt={`${label} ${i + 1}`}
                  className="h-16 w-24 object-cover rounded-lg shrink-0"
                />
                <div className="flex flex-col gap-0.5 ml-auto">
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); moveUp(i) }}
                    disabled={i === 0}
                    className="p-1 rounded hover:bg-muted disabled:opacity-25 transition-opacity"
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); moveDown(i) }}
                    disabled={i === values.length - 1}
                    className="p-1 rounded hover:bg-muted disabled:opacity-25 transition-opacity"
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); remove(i) }}
                  className="p-1.5 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors shrink-0"
                >
                  <X size={14} />
                </button>
              </div>
            </Reorder.Item>
          ))}
        </Reorder.Group>
      )}

      {values.length < maxFiles && (
        <div
          {...getRootProps()}
          className={cn(
            'border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all',
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50 hover:bg-muted/50'
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
            <Camera size={20} />
            <p className="text-sm font-medium">{label}を追加</p>
            <p className="text-xs">{values.length} / {maxFiles}枚</p>
          </div>
        </div>
      )}
    </div>
  )
}
