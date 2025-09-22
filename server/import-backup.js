const fs = require('fs');
const path = require('path');
const { connect } = require('./db');
const Models = require('./models');

const filePath = process.argv[2] || path.join(__dirname, 'data', 'backup.json');

(async () => {
  await connect();
  if (!fs.existsSync(filePath)) {
    console.error('Backup file not found:', filePath);
    process.exit(2);
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  const backup = JSON.parse(raw);
  for (const key of Object.keys(backup)) {
    if (!key.startsWith('tms_')) continue;
    const collectionName = key.replace('tms_', '');
    const items = backup[key] || [];
    const Model = Models[collectionName];
    if (!Model) continue;
    await Model.deleteMany({});
    if (items.length > 0) {
      const docs = items.map(i => ({ id: i.id, data: i }));
      await Model.insertMany(docs);
    }
    console.log(`Imported ${items.length} into ${collectionName}`);
  }
  console.log('Import complete');
  const counts = {};
  for (const name of Object.keys(Models)) {
    counts[name] = await Models[name].countDocuments();
  }
  console.log('Counts after import:', counts);
  process.exit(0);
})();
