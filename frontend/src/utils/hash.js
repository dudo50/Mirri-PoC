async function bufferToHex(buffer) {
  const hex = Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
  return '0x' + hex
}

export async function sha256ToBytes32(text) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return bufferToHex(buffer)
}

export async function sha256FileToBytes32(file) {
  const buffer = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return bufferToHex(buffer)
}

export function isBytes32Hex(value) {
  return /^0x[0-9a-fA-F]{64}$/.test(value)
}
