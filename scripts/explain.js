
require('dotenv').config();

const mongoose = require('mongoose');
const Note = require('../src/models/note');

const pick = (r) =>
  (Array.isArray(r) ? r[0] : r).executionStats;

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  await Note.syncIndexes();

  const scan = pick(
    await Note.find({ tags: 'docker' })
      .hint({ $natural: 1 })
      .explain('executionStats')
  );

  const idx = pick(
    await Note.find({ tags: 'docker' })
      .explain('executionStats')
  );

  console.table({
    'Quet toan bo': {
      docsExamined: scan.totalDocsExamined,
      returned: scan.nReturned,
      ms: scan.executionTimeMillis
    },

    'Dung chi muc': {
      docsExamined: idx.totalDocsExamined,
      returned: idx.nReturned,
      ms: idx.executionTimeMillis
    }
  });

  console.log(
    'Ti le giam docsExamined:',
    (
      scan.totalDocsExamined /
      idx.totalDocsExamined
    ).toFixed(2) + ' lan'
  );

  await mongoose.disconnect();
})().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
