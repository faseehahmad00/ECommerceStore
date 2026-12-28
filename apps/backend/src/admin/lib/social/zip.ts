const table = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  return c >>> 0
})

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of bytes) {
    c = table[(c ^ byte) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

/**
 * Packs files into a ZIP without compressing them, since PNGs hardly shrink.
 * Names must be plain ASCII.
 */
export async function zipFiles(files: { name: string; blob: Blob }[]): Promise<Blob> {
  const parts: BlobPart[] = []
  const directory: BlobPart[] = []
  let offset = 0
  let directorySize = 0

  for (const { name, blob } of files) {
    const crc = crc32(new Uint8Array(await blob.arrayBuffer()))
    const label = new TextEncoder().encode(name)
    // Shared by the file's own header and its entry in the directory.
    const common = (view: DataView, at: number) => {
      view.setUint16(at, 20, true)
      view.setUint32(at + 6, 0x00210000, true) // 1 January 1980
      view.setUint32(at + 10, crc, true)
      view.setUint32(at + 14, blob.size, true)
      view.setUint32(at + 18, blob.size, true)
      view.setUint16(at + 22, label.length, true)
    }
    const head = new DataView(new ArrayBuffer(30))
    head.setUint32(0, 0x04034b50, true)
    common(head, 4)
    const entry = new DataView(new ArrayBuffer(46))
    entry.setUint32(0, 0x02014b50, true)
    entry.setUint16(4, 20, true)
    common(entry, 6)
    entry.setUint32(42, offset, true)

    parts.push(head.buffer as ArrayBuffer, label, blob)
    directory.push(entry.buffer as ArrayBuffer, label)
    offset += 30 + label.length + blob.size
    directorySize += 46 + label.length
  }

  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, directorySize, true)
  end.setUint32(16, offset, true)
  return new Blob([...parts, ...directory, end.buffer as ArrayBuffer], { type: "application/zip" })
}
