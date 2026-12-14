import { connectDb, disconnectDb } from '../config/db.js';
import { seedReferenceContent } from '../services/seedService.js';

await connectDb();
const counts = await seedReferenceContent();
console.log(`Seeded ${counts.recommendations} recommendations and ${counts.resources} resources.`);
await disconnectDb();
