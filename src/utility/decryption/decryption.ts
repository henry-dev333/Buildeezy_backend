
//local testing code

// import crypto from 'crypto'
// import { config } from '../../domain/token/key'
// export function decryption(data: string) {
//   const buffer = Buffer.from(data, 'base64')
//   try {
//     const decrypted = crypto.privateDecrypt(
//       {
//         key: config.privateKey,
//         passphrase: 'Buildeezy',
//         padding: crypto.constants.RSA_NO_PADDING,
//       },
//       buffer
//     )
//     const unpaddedData = removePKCS1v15Padding(decrypted)
//     return unpaddedData.toString('utf8')
//   } catch (error) {
//     console.error('RSA decryption failed:', error)
//     throw new Error('Failed to decrypt credentials')
//   }
// }
// function removePKCS1v15Padding(buffer: Buffer): Buffer {
//   // PKCS1 v1.5 padding format: 0x00 0x02 [random bytes] 0x00 [data]
//   let i = 0
//   // Check first byte should be 0x00
//   if (buffer[i] !== 0x00) {
//     throw new Error('Invalid PKCS1 padding: first byte should be 0x00')
//   }
//   i++
//   // Check second byte should be 0x02 for encryption padding
//   if (buffer[i] !== 0x02) {
//     throw new Error('Invalid PKCS1 padding: second byte should be 0x02')
//   }
//   i++
//   while (i < buffer.length && buffer[i] !== 0x00) {
//     i++
//   }
//   if (i >= buffer.length) {
//     throw new Error('Invalid PKCS1 padding: no separator found')
//   }
//   i++
//   return buffer.slice(i)
// }
// export function encryption(data: string) {
//   const buffer = Buffer.from(data, 'utf8')
//   try {
//     // Add PKCS1 v1.5 padding manually and use RSA_NO_PADDING
//     const paddedData = addPKCS1v15Padding(buffer, 256) // Assuming 2048-bit RSA key (256 bytes)
//     const encrypted = crypto.publicEncrypt(
//       {
//         key: config.publicKey,
//         padding: crypto.constants.RSA_NO_PADDING,
//       },
//       paddedData
//     )
//     return encrypted.toString('base64')
//   } catch (error) {
//     console.error('RSA encryption failed:', error)
//     throw new Error('Failed to encrypt data')
//   }
// }
// function addPKCS1v15Padding(data: Buffer, keySize: number): Buffer {
//   const paddingLength = keySize - data.length - 3
//   if (paddingLength < 8) {
//     throw new Error('Data too large for RSA key size')
//   }
//   const result = Buffer.alloc(keySize)
//   let offset = 0
//   // First byte: 0x00
//   result[offset++] = 0x00
//   // Second byte: 0x02 (for encryption)
//   result[offset++] = 0x02
  
//   // Random padding bytes (all non-zero)
//   for (let i = 0; i < paddingLength; i++) {
//     let randomByte
//     do {
//       randomByte = crypto.randomBytes(1)[0]
//     } while (randomByte === 0) // Ensure non-zero
//     result[offset++] = randomByte
//   }
//   // Separator: 0x00
//   result[offset++] = 0x00
//   // Actual data
//   data.copy(result, offset)
//   return result
// }

   





//deployment code

import crypto from 'crypto'
import { config } from '../../domain/token/key'
export function decryption(data: string) {
  const buffer = Buffer.from(data, 'base64')
  const decrypted = crypto.privateDecrypt(
    {
      key: config.privateKey,
      passphrase: 'Buildeezy',
      padding: crypto.constants.RSA_PKCS1_PADDING,
    },
    buffer
  )
  return decrypted.toString('utf8')
}
export function encryption(data: string) {
  const buffer = Buffer.from(data, 'utf8')
  const encrypted = crypto.publicEncrypt(
    {
      key: config.publicKey,
      padding: crypto.constants.RSA_PKCS1_PADDING,
    },
    buffer
  )
  return encrypted.toString('base64')
}