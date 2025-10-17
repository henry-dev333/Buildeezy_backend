import bcrypt from 'bcrypt'
import cryptoJS from 'crypto-js'

export { isPasswordValid, hashPassword, encryptText, decryptText }

async function isPasswordValid({
  triedPassword,
  passwordHash,
}: {
  triedPassword: string
  passwordHash: string
}) {
  try {
    const passwordsMatch = await bcrypt.compare(triedPassword, passwordHash)
    if (!passwordsMatch) {
      return false
    }
    return true
  } catch (err) {
    return false
  }
}

async function hashPassword(password: string) {
  return await bcrypt.hash(password, 12)
}

function encryptText(text: string) {
  const encrypted = cryptoJS.AES.encrypt(text, 'FOURSTAR').toString()
  return encodeURIComponent(encrypted)
}

function decryptText(ciphertext: string) {
  const decoded = decodeURIComponent(ciphertext)
  const bytes = cryptoJS.AES.decrypt(decoded, 'FOURSTAR')
  return bytes.toString(cryptoJS.enc.Utf8)
}
