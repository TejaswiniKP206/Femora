// Usage: npm run set-role -- user@example.com moderator|admin|user
import { connectDb, disconnectDb } from '../config/db.js';
import { User } from '../models/User.js';

const [email, role] = process.argv.slice(2);
if (!email || !['user', 'moderator', 'admin'].includes(role)) {
  console.error('Usage: npm run set-role -- <email> <user|moderator|admin>');
  process.exit(1);
}
await connectDb();
const res = await User.updateOne({ email: email.toLowerCase() }, { role });
console.log(res.matchedCount ? `Updated role to ${role}.` : 'No user found with that email.');
await disconnectDb();
