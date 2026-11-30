// Delete the demo images a seed run uploaded, using the manifest that run wrote. Only keys matching the
// app's project demo key pattern are accepted.
//   node --env-file=.env.local scripts/dbops/r2-delete-seed.mjs <manifest.json> --yes
import { readFileSync } from "node:fs"
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3"
import { PROJECT_DEMO_KEY_PATTERN } from "../../apps/web/lib/project-storage-keys.mjs"
const [file] = process.argv.slice(2)
if (!file || !process.argv.includes("--yes")) throw new Error("Usage: r2-delete-seed.mjs <manifest.json> --yes")
const manifest = JSON.parse(readFileSync(file, "utf8"))
const keys = manifest.demos.map((demo) => demo.key)
if (keys.some((key) => !PROJECT_DEMO_KEY_PATTERN.test(key))) throw new Error("Manifest has an invalid key")
const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env
if (manifest.bucket !== R2_BUCKET_NAME) throw new Error("Manifest bucket does not match R2_BUCKET_NAME")
const s3 = new S3Client({ region: "auto", endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY } })
try { for (const key of keys) await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key })) } finally { s3.destroy() }
console.log(`Deleted ${keys.length} demo objects from ${R2_BUCKET_NAME}.`)
