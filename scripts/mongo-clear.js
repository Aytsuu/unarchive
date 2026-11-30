// Run inside the MongoDB container. MONGODB_DB_NAME and COLLECTION_NAME are supplied by the caller.
const admin = db.getSiblingDB("admin")
if (!admin.auth(process.env.MONGO_INITDB_ROOT_USERNAME, process.env.MONGO_INITDB_ROOT_PASSWORD)) {
  throw new Error("Could not authenticate to MongoDB.")
}

const name = process.env.MONGODB_DB_NAME
const target = process.env.COLLECTION_NAME
if (!name) throw new Error("MONGODB_DB_NAME is not set.")
if (!target || !/^(all|[A-Za-z_][A-Za-z0-9_.-]{0,63})$/.test(target) || target.startsWith("system.")) {
  throw new Error("COLLECTION_NAME must be one collection name or all.")
}

const database = db.getSiblingDB(name)
const names = database.getCollectionNames().filter((collection) => !collection.startsWith("system.")).sort()
const chosen = target === "all" ? names : names.filter((collection) => collection === target)
if (target !== "all" && !chosen.length) {
  print("No collection named " + target + ".")
  quit(1)
}
if (!chosen.length) {
  print("(no collections)")
  quit(0)
}
chosen.forEach((collection) => {
  const result = database.getCollection(collection).deleteMany({})
  print(collection + "\tdeleted " + result.deletedCount)
})
